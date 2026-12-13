import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export function passwordPolicy(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    throw Object.assign(Error("Use a password with 12–128 characters."), {
      status: 400,
    });
}
export async function hashPassword(password) {
  passwordPolicy(password);
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return "scrypt$" + salt + "$" + hash.toString("hex");
}
export async function verifyPassword(password, stored) {
  if (typeof password !== "string" || password.length > 128) return false;
  const [algorithm, salt, hex] = String(stored).split("$");
  if (algorithm !== "scrypt" || !salt || !hex) return false;
  const hash = await scrypt(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  const expected = Buffer.from(hex, "hex");
  return expected.length === hash.length && timingSafeEqual(expected, hash);
}
export function fail(message, status = 400) {
  throw Object.assign(Error(message), { status });
}
export function assertSafeJson(value, depth = 0) {
  if (depth > 15) fail("Request is too deeply nested.");
  if (typeof value === "string" && value.length > 30000)
    fail("A text field is too long.");
  if (Array.isArray(value) && value.length > 1000) fail("Too many items.");
  if (value && typeof value === "object")
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key))
        fail("Invalid field.");
      assertSafeJson(item, depth + 1);
    }
}
export function validateLinks(value, key = "") {
  if (
    typeof value === "string" &&
    /^(image|logo|photo|receipt|url|link|linkedin|instagram)$/i.test(key) &&
    value &&
    !/^https?:\/\//i.test(value) &&
    !/^\/api\/uploads\/[a-f0-9-]{36}$/.test(value)
  )
    fail("Use an uploaded image or an HTTPS/HTTP URL.");
  if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) validateLinks(v, k);
}
