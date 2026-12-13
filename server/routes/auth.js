import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { pool, transaction } from "../db/pool.js";
import {
  lockWorkspace,
  loadErp,
  persistErp,
  decode,
} from "../db/repository.js";
import { verifyPassword, hashPassword, digest, fail } from "../lib/security.js";
import {
  signedIn,
  sameOrigin,
  csrf,
  createSession,
  safeIdentity,
  cookieName,
  cookieOptions,
  cookieToken,
  adminOnly,
} from "../lib/auth.js";
export const authRouter = Router();
authRouter.get("/me", (req, res) =>
  res.json({
    user: req.identity ? safeIdentity(req.identity.user) : null,
    csrfToken: req.identity?.csrf || null,
  }),
);
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
});
authRouter.post("/login", sameOrigin, limiter, async (req, res) => {
  const email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    password = req.body.password;
  const [accounts] = await pool.execute(
    "SELECT a.password_hash,u.payload FROM auth_accounts a JOIN erp_users u ON u.id=a.user_id WHERE a.email=?",
    [email],
  );
  // Always perform password hashing, including unknown emails, to reduce timing differences.
  const account = accounts[0],
    user = account ? decode(account.payload) : null;
  const valid = await verifyPassword(
    password,
    account?.password_hash ||
      "scrypt$00000000000000000000000000000000$" + "00".repeat(64),
  );
  if (!valid || user?.active === false || !user)
    fail("Email or password is incorrect.", 401);
  const session = await transaction(async (db) => {
    await lockWorkspace(db, "erp");
    const before = await loadErp(db),
      after = structuredClone(before);
    const fresh = after.users.find(
      (u) => u.id === user.id && u.active !== false,
    );
    if (!fresh) fail("This account is inactive.", 401);
    const [currentAccount] = await db.execute(
      "SELECT password_hash FROM auth_accounts WHERE user_id=?",
      [user.id],
    );
    if (currentAccount[0]?.password_hash !== account.password_hash)
      fail("Credentials changed. Sign in again.", 401);
    const previous = cookieToken(req);
    if (previous)
      await db.execute("DELETE FROM auth_sessions WHERE token_hash=?", [
        digest(previous),
      ]);
    const result = await createSession(db, user.id);
    after.audit.unshift({
      id: crypto.randomUUID(),
      user: fresh.name,
      userId: fresh.id,
      action: "login",
      module: "auth",
      detail: "Signed in",
      timestamp: new Date().toISOString(),
    });
    await persistErp(db, before, after);
    return result;
  });
  res
    .cookie(cookieName, session.token, cookieOptions)
    .json({ user: safeIdentity(user), csrfToken: session.csrfToken });
});
authRouter.post("/logout", signedIn, sameOrigin, csrf, async (req, res) => {
  await pool.execute("DELETE FROM auth_sessions WHERE token_hash=?", [
    req.identity.tokenHash,
  ]);
  res.clearCookie(cookieName, cookieOptions).json({ ok: true });
});
authRouter.post("/password", signedIn, sameOrigin, csrf, async (req, res) => {
  const hash = await hashPassword(req.body.next);
  await transaction(async (db) => {
    await lockWorkspace(db, "erp");
    const [rows] = await db.execute(
      "SELECT password_hash FROM auth_accounts WHERE user_id=? FOR UPDATE",
      [req.identity.user.id],
    );
    if (
      !rows[0] ||
      !(await verifyPassword(req.body.current, rows[0].password_hash))
    )
      fail("Current password is incorrect.");
    await db.execute(
      "UPDATE auth_accounts SET password_hash=? WHERE user_id=?",
      [hash, req.identity.user.id],
    );
    await db.execute("DELETE FROM auth_sessions WHERE user_id=?", [
      req.identity.user.id,
    ]);
    const before = await loadErp(db),
      after = structuredClone(before);
    after.audit.unshift({
      id: crypto.randomUUID(),
      user: req.identity.user.name,
      userId: req.identity.user.id,
      action: "password-change",
      module: "auth",
      detail: "Changed password and revoked sessions",
      timestamp: new Date().toISOString(),
    });
    await persistErp(db, before, after);
  });
  res.clearCookie(cookieName, cookieOptions).json({ ok: true });
});
authRouter.post(
  "/users/:id/password",
  signedIn,
  adminOnly,
  sameOrigin,
  csrf,
  async (req, res) => {
    const hash = await hashPassword(req.body.password);
    await transaction(async (db) => {
      await lockWorkspace(db, "erp");
      const before = await loadErp(db),
        after = structuredClone(before);
      const target = after.users.find((u) => u.id === req.params.id);
      if (!target) fail("User not found.", 404);
      await db.execute(
        "INSERT INTO auth_accounts(user_id,email,password_hash) VALUES (?,?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash),email=VALUES(email)",
        [target.id, target.email.toLowerCase(), hash],
      );
      await db.execute("DELETE FROM auth_sessions WHERE user_id=?", [
        target.id,
      ]);
      after.audit.unshift({
        id: crypto.randomUUID(),
        user: req.identity.user.name,
        userId: req.identity.user.id,
        action: "password-reset",
        module: "users",
        detail: "Reset access for " + target.name,
        timestamp: new Date().toISOString(),
      });
      await persistErp(db, before, after);
    });
    res.json({ ok: true });
  },
);
