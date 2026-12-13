import express from "express";
import helmet from "helmet";
import { resolve } from "node:path";
import { config } from "./config.js";
import { pool } from "./db/pool.js";
import { identity } from "./lib/auth.js";
import { assertSafeJson } from "./lib/security.js";
import { authRouter } from "./routes/auth.js";
import { cmsRouter } from "./routes/cms.js";
import { erpRouter } from "./routes/erp.js";
import { uploadsRouter } from "./routes/uploads.js";
export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", Number(process.env.TRUST_PROXY || 0));
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.production ? [] : null,
      },
    },
    strictTransportSecurity: config.production ? undefined : false,
  }),
);
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ error: "Database unavailable." });
  }
});
app.use(
  "/api",
  express.json({ limit: "2mb" }),
  (req, res, next) => {
    try {
      assertSafeJson(req.body);
      next();
    } catch (e) {
      next(e);
    }
  },
  identity,
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
);
app.use("/api/auth", authRouter);
app.use("/api", cmsRouter);
app.use("/api/erp", erpRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "API route not found." }),
);
app.use(
  express.static(resolve("dist"), {
    index: false,
    maxAge: config.production ? "1h" : 0,
  }),
);
app.get("/{*path}", (req, res) =>
  res.set("Cache-Control", "no-cache").sendFile(resolve("dist/index.html")),
);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const codes = {
    ER_DUP_ENTRY: 409,
    ER_ROW_IS_REFERENCED_2: 409,
    ER_NO_REFERENCED_ROW_2: 400,
    LIMIT_FILE_SIZE: 413,
  };
  const status =
    error.status ||
    codes[error.code] ||
    (error.message?.includes("Your role cannot") ? 403 : 400);
  const internal = [
    "ECONNREFUSED",
    "ENOTFOUND",
    "ER_BAD_DB_ERROR",
    "ER_NO_SUCH_TABLE",
    "ER_PARSE_ERROR",
    "EACCES",
  ].includes(error.code);
  if (internal) console.error("API failure:", error.code);
  res
    .status(internal ? 503 : status)
    .json({
      error: internal
        ? "The server could not complete this request. Contact your administrator."
        : error.code === "ER_DUP_ENTRY"
          ? "This record already exists."
          : error.code?.startsWith("ER_")
            ? "This change conflicts with a linked database record."
            : error.message || "Request failed.",
    });
});
