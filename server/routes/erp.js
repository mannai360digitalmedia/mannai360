import { Router } from "express";
import { pool, transaction } from "../db/pool.js";
import {
  loadErp,
  persistErp,
  lockWorkspace,
  decode,
} from "../db/repository.js";
import { createErpEngine } from "../../shared/erpEngine.js";
import { schemas } from "../../src/erp/data/schemas.js";
import { canAccess } from "../../src/erp/context/permissions.js";
import { signedIn, sameOrigin, csrf, safeIdentity } from "../lib/auth.js";
import { digest, fail, hashPassword, validateLinks } from "../lib/security.js";
const actionModules = {
  reviewRequest: null,
  checkAttendance: "attendance",
  runPayroll: "payroll",
  markPayrollPaid: "payroll",
  addTaskComment: "tasks",
  addFollowUp: "leads",
  convertLead: "leads",
  convertQuotation: "quotations",
  recordPayment: "invoices",
  mockEmailInvoice: "invoices",
  runRecurring: "recurring",
  onboardClient: "onboarding",
  saveCompany: "settings",
  savePermissions: "users",
};
const recordFields = (collection) =>
  collection === "quotations" || collection === "invoices"
    ? [
        "clientId",
        "date",
        "dueDate",
        "items",
        "discount",
        "taxType",
        "terms",
        "status",
      ]
    : schemas[collection]?.fields
        .filter((f) => f.type !== "password")
        .map((f) => f.name);
export function sanitizeRecord(collection, input) {
  const fields = recordFields(collection);
  if (!fields) fail("Unsupported collection.");
  const row = Object.fromEntries(
    fields
      .filter((key) => Object.hasOwn(input, key))
      .map((key) => [key, input[key]]),
  );
  if (input.id) row.id = input.id;
  for (const field of schemas[collection]?.fields || []) {
    if (
      !field.optional &&
      !["checkbox", "image", "contacts"].includes(field.type) &&
      (row[field.name] === undefined || row[field.name] === "")
    )
      fail(field.label + " is required.");
    if (
      field.type === "number" &&
      row[field.name] != null &&
      !Number.isFinite(row[field.name])
    )
      fail(field.label + " must be a number.");
  }
  validateLinks(row);
  if (row.items) {
    if (row.items.length > 100) fail("Maximum 100 line items.");
    row.items = row.items.map((item) => ({
      description: item.description,
      qty: item.qty,
      rate: item.rate,
      gst: item.gst,
    }));
  }
  return row;
}
export const erpRouter = Router();
erpRouter.use(signedIn);
erpRouter.get("/bootstrap", async (req, res) => {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const data = await loadErp(db);
    const user = data.users.find(
      (u) => u.id === req.identity.user.id && u.active !== false,
    );
    if (!user) fail("User unavailable.", 401);
    const engine = createErpEngine(data, user);
    const result = {
      data: engine.getData(),
      user: safeIdentity(user),
      permissions: data.permissions,
      users: [],
    };
    await db.commit();
    res.json(result);
  } catch (e) {
    await db.rollback();
    throw e;
  } finally {
    db.release();
  }
});
erpRouter.post("/mutate", sameOrigin, csrf, async (req, res) => {
  const {
    action,
    collection,
    record,
    id,
    args = [],
    requestId,
    expectedVersion,
  } = req.body;
  if (
    !["saveRecord", "deleteRecord", ...Object.keys(actionModules)].includes(
      action,
    )
  )
    fail("Unsupported action.");
  if (
    !Array.isArray(args) ||
    args.length > 4 ||
    typeof requestId !== "string" ||
    !/^[a-f0-9-]{36}$/.test(requestId)
  )
    fail("Invalid request.");
  const module =
    action === "saveRecord" || action === "deleteRecord"
      ? collection
      : action === "reviewRequest"
        ? args[0]
        : actionModules[action];
  const access =
    action === "saveRecord"
      ? record?.id
        ? "edit"
        : "create"
      : action === "deleteRecord"
        ? "delete"
        : action === "runPayroll"
          ? "create"
          : action === "checkAttendance" && args[1] === "in"
            ? "create"
            : "edit";
  if (
    (collection === "users" || action === "savePermissions") &&
    req.identity.user.role !== "Admin"
  )
    fail("Only administrators manage accounts.", 403);
  const safe =
    action === "saveRecord" ? sanitizeRecord(collection, record || {}) : null;
  const passwordHash =
    action === "saveRecord" && collection === "users" && record?.password
      ? await hashPassword(record.password)
      : null;
  if (
    action === "saveRecord" &&
    collection === "users" &&
    !record?.id &&
    !passwordHash
  )
    fail("A 12+ character initial password is required.");
  const bodyHash = digest(
    JSON.stringify({ action, collection, record, id, args, expectedVersion }),
  );
  const result = await transaction(async (db) => {
    await lockWorkspace(db, "erp");
    const before = await loadErp(db),
      user = before.users.find(
        (u) => u.id === req.identity.user.id && u.active !== false,
      );
    if (
      (collection === "users" || action === "savePermissions") &&
      user?.role !== "Admin"
    )
      fail("Administrator access required.", 403);
    if (!canAccess(before, user, module, access))
      fail("Your role cannot perform this action.", 403);
    const [cached] = await db.execute(
      "SELECT body_hash,response FROM api_requests WHERE user_id=? AND request_id=?",
      [user.id, requestId],
    );
    if (cached.length) {
      if (cached[0].body_hash !== bodyHash)
        fail("Request identifier was reused with different data.", 409);
      return decode(cached[0].response);
    }
    if (["saveRecord", "deleteRecord"].includes(action)) {
      const recordId = safe?.id || id;
      if (recordId) {
        const old = before[collection]?.find((r) => r.id === recordId);
        if (!old) fail("Record not found.", 404);
        if (Number(expectedVersion) !== old._version)
          fail("Someone else changed this record. Refresh and try again.", 409);
      }
    }
    const engine = createErpEngine(before, user);
    let value;
    if (action === "saveRecord") value = engine.saveRecord(collection, safe);
    else if (action === "deleteRecord")
      value = engine.deleteRecord(collection, id);
    else {
      if (action === "saveCompany") validateLinks(args[0]);
      if (action === "runRecurring" && args.length)
        fail("Scheduler date is controlled by the server.");
      value = engine[action](...args);
    }
    const after = engine.snapshot();
    await persistErp(db, before, after);
    if (action === "saveRecord" && collection === "users") {
      const account = value;
      if (passwordHash) {
        await db.execute(
          "INSERT INTO auth_accounts(user_id,email,password_hash) VALUES (?,?,?) ON DUPLICATE KEY UPDATE email=VALUES(email),password_hash=VALUES(password_hash)",
          [account.id, account.email.toLowerCase(), passwordHash],
        );
        await db.execute("DELETE FROM auth_sessions WHERE user_id=?", [
          account.id,
        ]);
      } else
        await db.execute("UPDATE auth_accounts SET email=? WHERE user_id=?", [
          account.email.toLowerCase(),
          account.id,
        ]);
      if (account.active === false)
        await db.execute("DELETE FROM auth_sessions WHERE user_id=?", [
          account.id,
        ]);
    }
    const response = { ok: true, result: value ?? null };
    await db.execute(
      "INSERT INTO api_requests(user_id,request_id,body_hash,response) VALUES (?,?,?,?)",
      [user.id, requestId, bodyHash, JSON.stringify(response)],
    );
    return response;
  });
  res.json(result);
});
