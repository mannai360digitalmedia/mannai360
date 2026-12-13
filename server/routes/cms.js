import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { pool, transaction } from "../db/pool.js";
import {
  loadCms,
  persistCms,
  lockWorkspace,
  publicCms,
} from "../db/repository.js";
import { signedIn, adminOnly, sameOrigin, csrf } from "../lib/auth.js";
import { fail, validateLinks } from "../lib/security.js";
import { sendContactNotification } from "../lib/mailer.js";
export const cmsRouter = Router();
cmsRouter.get("/content", async (req, res) =>
  res.json(publicCms(await loadCms(pool))),
);
cmsRouter.get("/admin/content", signedIn, adminOnly, async (req, res) =>
  res.json(await loadCms(pool)),
);
const collections = [
  "services",
  "clients",
  "projects",
  "testimonials",
  "team",
  "messages",
  "subscribers",
  "media",
];
const pages = ["settings", "home", "about", "copy"];
cmsRouter.post(
  "/admin/content",
  signedIn,
  adminOnly,
  sameOrigin,
  csrf,
  async (req, res) => {
    const { action, collection, record, id, changes, revision } = req.body;
    await transaction(async (db) => {
      await lockWorkspace(db, "cms");
      const data = await loadCms(db);
      if (Number(revision) !== data._revision)
        fail("Website content changed elsewhere. Refresh before saving.", 409);
      if (action === "patch") {
        if (!changes || typeof changes !== "object")
          fail("Changes are required.");
        for (const key of Object.keys(changes)) {
          if (!pages.includes(key)) fail("This section cannot be replaced.");
          validateLinks(changes[key]);
          data[key] = changes[key];
        }
      } else if (action === "save" && collections.includes(collection)) {
        if (["subscribers", "messages"].includes(collection)) {
          const existing = data[collection].find((r) => r.id === record?.id);
          if (!existing) fail("Submission not found.", 404);
          if (collection !== "messages") fail("Subscribers cannot be edited.");
          existing.read = Boolean(record.read);
        } else {
          validateLinks(record);
          const next = { ...record, id: record.id || crypto.randomUUID() };
          const i = data[collection].findIndex((r) => r.id === next.id);
          if (record.id && i < 0) fail("Record no longer exists.", 404);
          if (i < 0) data[collection].push(next);
          else data[collection][i] = next;
        }
      } else if (action === "delete" && collections.includes(collection)) {
        data[collection] = data[collection].filter((r) => r.id !== id);
      } else fail("Unsupported content action.");
      data.activity = [
        {
          id: crypto.randomUUID(),
          text: "Content " + action + " by " + req.identity.user.name,
          date: new Date().toISOString(),
        },
        ...(data.activity || []),
      ].slice(0, 100);
      await persistCms(db, data);
    });
    res.json(await loadCms(pool));
  },
);
const publicLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many submissions. Try again later." },
});
const emailValid = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
cmsRouter.post("/contact", sameOrigin, publicLimit, async (req, res) => {
  const { name, email, company = "", subject, message } = req.body;
  if (
    !emailValid(email) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 100 ||
    typeof subject !== "string" ||
    !subject.trim() ||
    subject.length > 200 ||
    typeof message !== "string" ||
    message.trim().length < 10 ||
    message.length > 10000
  )
    fail("Enter a valid name, email, subject and message.");
  await transaction(async (db) => {
    await lockWorkspace(db, "cms");
    const data = await loadCms(db);
    data.messages.push({
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: String(company).slice(0, 200),
      subject: subject.trim(),
      message: message.trim(),
      read: false,
      date: new Date().toISOString(),
    });
    await persistCms(db, data);
  });
  // Send email notification (non-blocking)
  sendContactNotification({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    company: String(company).slice(0, 200),
    subject: subject.trim(),
    message: message.trim(),
  }).catch((e) => console.error("Contact email error:", e.message));
  res.status(201).json({ ok: true });
}); 
cmsRouter.post("/newsletter", sameOrigin, publicLimit, async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  if (!emailValid(email)) fail("Enter a valid email.");
  await transaction(async (db) => {
    await lockWorkspace(db, "cms");
    const data = await loadCms(db);
    if (data.subscribers.some((x) => x.email === email))
      fail("You’re already subscribed.", 409);
    data.subscribers.push({
      id: crypto.randomUUID(),
      email,
      date: new Date().toISOString(),
    });
    await persistCms(db, data);
  });
  res.status(201).json({ ok: true });
});
