import { pool } from "../db/pool.js";
import { migrations } from "../db/schema.js";
try {
  for (const sql of migrations) await pool.query(sql);
  await pool.execute(
    "INSERT IGNORE INTO schema_migrations(version) VALUES (1)",
  );
  await pool.execute(
    "INSERT IGNORE INTO schema_migrations(version) VALUES (2)",
  );
  console.log("MySQL schema v2 is ready (monthly and shoot schedules).");
} finally {
  await pool.end();
}
