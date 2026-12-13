import { pool, transaction } from "../db/pool.js";
import { persistErp, persistCms } from "../db/repository.js";
import { emptyErp, initialWebsite } from "../db/initial.js";
import { config } from "../config.js";
import { hashPassword } from "../lib/security.js";
const demo = process.argv.includes("--demo");
if (
  demo &&
  (process.env.RUN_DB_TESTS !== "true" || !config.db.database.endsWith("_test"))
)
  throw Error("Demo fixtures are restricted to isolated test databases.");
try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
    password = process.env.ADMIN_PASSWORD;
  if (!email || !password)
    throw Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD in the server environment before seeding.",
    );
  const passwordHash = await hashPassword(password);
  await transaction(async (db) => {
    const [existing] = await db.query("SELECT name FROM workspace_state");
    if (existing.length)
      throw Error(
        "Database already contains application data. Seeding never overwrites it.",
      );
    const state = demo
      ? (await import("../../src/erp/data/seed.js")).createSeed()
      : emptyErp();
    const admin = {
      id: "u1",
      name: process.env.ADMIN_NAME || "Mannai360 Admin",
      email,
      role: "Admin",
      active: true,
      employeeId: "",
    };
    state.users = [admin];
    state.audit = [
      {
        id: crypto.randomUUID(),
        user: admin.name,
        userId: admin.id,
        action: "seed",
        module: "workspace",
        detail: demo
          ? "Initialized with illustrative ERP data"
          : "Initialized empty ERP",
        timestamp: new Date().toISOString(),
      },
    ];
    await db.execute(
      "INSERT INTO workspace_state(name,payload) VALUES ('erp',?)",
      [
        JSON.stringify({
          company: state.company,
          permissions: state.permissions,
        }),
      ],
    );
    await persistErp(db, {}, state);
    await db.execute(
      "INSERT INTO auth_accounts(user_id,email,password_hash) VALUES (?,?,?)",
      [admin.id, email, passwordHash],
    );
    const site = demo
      ? structuredClone((await import("../../src/data/seed.js")).seed)
      : await initialWebsite();
    site.messages = [];
    site.subscribers = [];
    site.media = [];
    site.copy.pages.thisDemonstrationStoresContactMessagesNewsletterSubscriptions =
      "Contact messages and newsletter subscriptions are saved on our server so our team can respond. Contact us to request access or deletion.";
    site.copy.pages.forQuestionsDemoRecordsCanBeDeleted =
      " for privacy and deletion requests. Please do not submit unnecessary sensitive information.";
    site.copy.pages.thankYouForReachingOutYourMessage =
      "Thank you for reaching out. Your message has been received.";
    await db.execute(
      "INSERT INTO workspace_state(name,payload) VALUES ('cms',?)",
      [JSON.stringify({})],
    );
    await persistCms(db, site);
  });
  console.log(
    demo
      ? "Seeded website and illustrative ERP data. Only the configured admin can sign in."
      : "Initialized website example content and an empty ERP.",
  );
} finally {
  await pool.end();
}
