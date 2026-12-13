import { randomBytes, timingSafeEqual } from "node:crypto";
import { pool } from "../db/pool.js";
import { decode } from "../db/repository.js";
import { config } from "../config.js";
import { digest, fail } from "./security.js";
export const cookieName = "mannai360_session";
export function cookieToken(req) {
  return (
    req.headers.cookie
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1) || ""
  );
}
export const cookieOptions = {
  httpOnly: true,
  secure: config.production,
  sameSite: "lax",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};
export async function identity(req, res, next) {
  try {
    const token = cookieToken(req);
    req.identity = null;
    if (/^[a-f0-9]{64}$/.test(token)) {
      const [rows] = await pool.execute(
        "SELECT s.user_id,s.csrf_token,u.payload FROM auth_sessions s JOIN erp_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()",
        [digest(token)],
      );
      if (rows.length) {
        const user = decode(rows[0].payload);
        if (user.active !== false)
          req.identity = {
            user,
            csrf: rows[0].csrf_token,
            tokenHash: digest(token),
          };
      }
    }
    next();
  } catch (error) {
    next(error);
  }
}
export function signedIn(req, res, next) {
  if (!req.identity)
    return res.status(401).json({ error: "Please sign in again." });
  next();
}
export function adminOnly(req, res, next) {
  if (req.identity?.user.role !== "Admin")
    return res.status(403).json({ error: "Administrator access required." });
  next();
}
export function sameOrigin(req, res, next) {
  if (req.get("origin") !== config.origin)
    return res.status(403).json({ error: "Request origin is not allowed." });
  next();
}
export function csrf(req, res, next) {
  const expected = req.identity?.csrf,
    actual = req.get("x-csrf-token");
  if (
    !expected ||
    !actual ||
    Buffer.byteLength(actual) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  )
    return res
      .status(403)
      .json({ error: "Session verification failed. Refresh and try again." });
  next();
}
export async function createSession(db, userId) {
  const token = randomBytes(32).toString("hex"),
    csrfToken = randomBytes(24).toString("hex");
  await db.execute(
    "INSERT INTO auth_sessions(token_hash,user_id,csrf_token,expires_at) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL 8 HOUR))",
    [digest(token), userId, csrfToken],
  );
  return { token, csrfToken };
}
export const safeIdentity = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  employeeId: user.employeeId || "",
  active: user.active !== false,
});
