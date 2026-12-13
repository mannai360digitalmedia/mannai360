import { pool, transaction } from "../db/pool.js";
import { lockWorkspace, loadErp, persistErp } from "../db/repository.js";
import { createErpEngine } from "../../shared/erpEngine.js";
try {
  const count = await transaction(async (db) => {
    await lockWorkspace(db, "erp");
    const before = await loadErp(db);
    const admin = before.users.find(
      (u) => u.role === "Admin" && u.active !== false,
    );
    if (!admin) throw Error("An active administrator is required for billing.");
    const engine = createErpEngine(before, admin);
    const result = engine.runRecurring();
    await persistErp(db, before, engine.snapshot());
    await db.query(
      "DELETE FROM auth_sessions WHERE expires_at<UTC_TIMESTAMP()",
    );
    await db.query(
      "DELETE FROM api_requests WHERE created_at<DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)",
    );
    return result;
  });
  console.log("Recurring invoices generated: " + count);
} finally {
  await pool.end();
}
