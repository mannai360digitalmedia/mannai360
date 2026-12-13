import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { signedIn, sameOrigin, csrf } from "../lib/auth.js";
import { fail } from "../lib/security.js";
import { loadErp } from "../db/repository.js";
import { canAccess } from "../../src/erp/context/permissions.js";
export const uploadsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 3 },
});
uploadsRouter.post(
  "/",
  signedIn,
  sameOrigin,
  csrf,
  upload.single("file"),
  async (req, res) => {
    if (!req.file) fail("Choose an image.");
    const scope =
      req.body.scope === "cms"
        ? "cms"
        : req.body.scope === "employee"
          ? "employee"
          : req.body.scope === "company"
            ? "company"
            : "expense";
    const state = await loadErp(pool),
      module =
        scope === "employee"
          ? "employees"
          : scope === "company"
            ? "settings"
            : "expenses";
    if (
      scope === "cms"
        ? req.identity.user.role !== "Admin"
        : !canAccess(state, req.identity.user, module, "create") &&
          !canAccess(state, req.identity.user, module, "edit")
    )
      fail("Upload is not permitted.", 403);
    const id = crypto.randomUUID(),
      filename = id + ".webp",
      path = resolve(config.uploadDir, filename);
    let bytes;
    try {
      const metadata = await sharp(req.file.buffer).metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format))
        throw Error("Unsupported format");
      bytes = await sharp(req.file.buffer, { limitInputPixels: 16000000 })
        .rotate()
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      fail("Upload a valid raster image (JPEG, PNG, or WebP).");
    }
    await mkdir(config.uploadDir, { recursive: true });
    await writeFile(path, bytes, { flag: "wx" });
    try {
      await pool.execute(
        "INSERT INTO uploads(id,filename,owner_id,scope) VALUES (?,?,?,?)",
        [id, filename, req.identity.user.id, scope],
      );
    } catch (e) {
      await unlink(path);
      throw e;
    }
    res.status(201).json({ url: "/api/uploads/" + id });
  },
);
uploadsRouter.get("/:id", async (req, res) => {
  if (!/^[a-f0-9-]{36}$/.test(req.params.id)) fail("Image not found.", 404);
  const [rows] = await pool.execute(
    "SELECT filename,owner_id,scope FROM uploads WHERE id=?",
    [req.params.id],
  );
  if (!rows.length) fail("Image not found.", 404);
  const file = rows[0];
  if (file.scope !== "cms") {
    if (!req.identity) fail("Please sign in.", 401);
    const state = await loadErp(pool),
      user = req.identity.user;
    const allowed =
      file.scope === "company" ||
      file.owner_id === user.id ||
      canAccess(
        state,
        user,
        file.scope === "employee"
          ? "employees"
          : file.scope === "company"
            ? "settings"
            : "expenses",
        "view",
      );
    if (!allowed) fail("Image access denied.", 403);
  }
  res
    .set(
      "Cache-Control",
      file.scope === "cms" ? "public,max-age=3600" : "private,no-store",
    )
    .type("webp")
    .sendFile(resolve(config.uploadDir, file.filename));
});
