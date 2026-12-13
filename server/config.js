import dotenv from "dotenv";
dotenv.config({ path: process.env.ENV_FILE || ".env", quiet: true });
export const config = {
  production: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT || 3000),
  origin: process.env.APP_ORIGIN || "http://localhost:5173",
  uploadDir: process.env.UPLOAD_DIR || "./var/uploads",
  db: {
    ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {}),
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "mannai360",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "mannai360",
    connectionLimit: 8,
    charset: "utf8mb4",
    dateStrings: true,
    decimalNumbers: true,
    ...(process.env.DB_SSL === "true"
      ? { ssl: { rejectUnauthorized: true } }
      : {}),
  },
};
if (
  config.production &&
  (!process.env.APP_ORIGIN || !config.origin.startsWith("https://"))
)
  throw Error("Production requires an HTTPS APP_ORIGIN.");
