import { mkdir, writeFile } from "node:fs/promises";
import { pool, transaction } from "../db/pool.js";
import { loadCms, persistCms, lockWorkspace } from "../db/repository.js";
import { emptyWebsite, initialWebsite } from "../db/initial.js";
// Restore only fields still equal to our cleared defaults; retain later edits.
export function restoreMissing(current, blank, original) {
  if (
    JSON.stringify(current) === JSON.stringify(blank) ||
    current === undefined
  )
    return structuredClone(original);
  if (
    current &&
    original &&
    typeof current === "object" &&
    typeof original === "object" &&
    !Array.isArray(current) &&
    !Array.isArray(original)
  ) {
    const result = { ...current };
    for (const key of Object.keys(original))
      result[key] = restoreMissing(current[key], blank?.[key], original[key]);
    return result;
  }
  return current;
}
try {
  const original = await initialWebsite(),
    blank = emptyWebsite();
  await transaction(async (db) => {
    await lockWorkspace(db, "cms");
    const current = await loadCms(db);
    await mkdir("var/backups", { recursive: true });
    await writeFile(
      "var/backups/website-before-restore-" + Date.now() + ".json",
      JSON.stringify(current),
      { mode: 0o600, flag: "wx" },
    );
    const restored = { ...current };
    for (const key of [
      "settings",
      "home",
      "about",
      "copy",
      "services",
      "projects",
      "clients",
      "team",
      "testimonials",
    ])
      restored[key] = restoreMissing(current[key], blank[key], original[key]);
    await persistCms(db, restored);
  });
  console.log(
    "Restored cleared public website content. ERP, accounts, submissions and later website edits were preserved.",
  );
} finally {
  await pool.end();
}
