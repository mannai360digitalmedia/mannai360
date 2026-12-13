import test from "node:test";
import assert from "node:assert/strict";
import { login } from "../../services/mockAuth.js";
import {
  getData,
  saveRecord,
  deleteRecord,
  previewUser,
  runPayroll,
  markPayrollPaid,
  reviewRequest,
  convertLead,
  addTaskComment,
  addFollowUp,
  convertQuotation,
  recordPayment,
  runRecurring,
  onboardClient,
} from "./mockErpApi.js";
import {
  today,
  addMonths,
  totals,
  numberToWords,
  csvText,
} from "../utils/format.js";
const memory = new Map(),
  session = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: (key) => memory.delete(key),
};
globalThis.sessionStorage = {
  getItem: (key) => session.get(key) ?? null,
  setItem: (key, value) => session.set(key, String(value)),
};
globalThis.window = new EventTarget();
test.beforeEach(() => {
  memory.clear();
  session.clear();
  login("admin@mannai360.com", "admin123");
});
test("ERP CRUD is isolated, audited, and prevents deleting relations", () => {
  const before = getData();
  const product = saveRecord("products", {
    name: "Test app",
    version: "1.0",
    status: "Active",
  });
  assert.ok(getData().products.some((p) => p.id === product.id));
  assert.equal(getData().audit[0].module, "products");
  deleteRecord("products", product.id);
  assert.equal(getData().products.length, before.products.length);
  assert.throws(() => deleteRecord("employees", "emp2"), /linked/);
});
test("Employee role hides private modules and enforces ownership and approvals", () => {
  previewUser("u5");
  assert.equal(getData().salary, undefined);
  assert.equal(getData().invoices, undefined);
  assert.ok(getData().attendance.every((r) => r.employeeId === "emp2"));
  assert.throws(() => saveRecord("employees", { name: "No" }), /cannot/);
  assert.throws(
    () => reviewRequest("timesheets", "ts1", "Approved"),
    /managers/,
  );
  assert.throws(
    () =>
      saveRecord("timesheets", {
        employeeId: "emp1",
        taskId: "task1",
        date: today(),
        hours: 3,
        status: "Submitted",
      }),
    /own records/,
  );
});
test("Attendance uniqueness and daily timesheet limits are validated", () => {
  const first = getData().attendance[0];
  assert.throws(
    () => saveRecord("attendance", { ...first, id: undefined }),
    /already exists/,
  );
  assert.throws(
    () =>
      saveRecord("timesheets", {
        employeeId: "emp2",
        taskId: "task1",
        project: "Test",
        date: today(),
        hours: 20,
        status: "Submitted",
      }),
    /24/,
  );
});
test("Salary revisions are preserved and payroll cannot run or pay twice", () => {
  const salary = getData().salary[0];
  saveRecord("salary", { ...salary, basic: salary.basic + 1000 });
  assert.equal(getData().salary[0].history.length, 1);
  const month = addMonths(today().slice(0, 8) + "01", -1).slice(0, 7);
  runPayroll(month);
  assert.equal(getData().payroll.length, 3);
  assert.throws(() => runPayroll(month), /already exists/);
  const pay = getData().payroll.find((p) => p.employeeId === "emp2");
  assert.ok(pay.net >= 0);
  markPayrollPaid(pay.id);
  assert.throws(() => markPayrollPaid(pay.id), /already paid/);
});
test("Advances are deducted only when payroll is paid and balance never doubles", () => {
  const month = addMonths(today().slice(0, 8) + "01", -1).slice(0, 7);
  const advance = getData().advances[0];
  saveRecord("advances", { ...advance, startMonth: month });
  runPayroll(month);
  const pay = getData().payroll.find((p) => p.employeeId === "emp2");
  assert.equal(pay.advanceTotal, 3000);
  assert.equal(getData().advances[0].repaid, 0);
  markPayrollPaid(pay.id);
  assert.equal(getData().advances[0].repaid, 3000);
  assert.throws(() => markPayrollPaid(pay.id));
  assert.equal(getData().advances[0].repaid, 3000);
});
test("GST totals, Indian number words and CSV escaping are deterministic", () => {
  const doc = {
    items: [{ description: "Design", qty: 2, rate: 1000, gst: 18 }],
    discount: 10,
    taxType: "Intrastate",
  };
  assert.deepEqual(totals(doc), {
    subtotal: 2000,
    discount: 200,
    taxable: 1800,
    tax: 324,
    cgst: 162,
    sgst: 162,
    igst: 0,
    total: 2124,
  });
  assert.equal(
    numberToWords(123456.25),
    "One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees and Twenty Five Paise Only",
  );
  assert.match(csvText([{ name: "=SUM(1)", note: 'a"b' }]), /'=SUM/);
});

test("Lead conversion is linked and idempotent; task comments retain author", () => {
  const client = convertLead("lead1");
  assert.equal(
    getData().leads.find((l) => l.id === "lead1").clientId,
    client.id,
  );
  assert.equal(client.leadId, "lead1");
  assert.throws(() => convertLead("lead1"), /already/);
  addTaskComment("task1", "Ready for review");
  assert.equal(getData().tasks[0].comments.at(-1).text, "Ready for review");
  addFollowUp("lead2", { date: today(), notes: "Discovery meeting" });
  assert.equal(getData().leads[1].followUps.length, 1);
});

test("Quotation-to-invoice-to-payment preserves links, totals, and prevents overpayment", () => {
  const quote = getData().quotations[0];
  assert.throws(() => convertQuotation(quote.id), /Accept/);
  saveRecord("quotations", { ...quote, status: "Accepted" });
  const invoice = convertQuotation(quote.id);
  assert.equal(invoice.quotationId, quote.id);
  assert.equal(getData().quotations[0].invoiceId, invoice.id);
  assert.throws(() => convertQuotation(quote.id), /already/);
  recordPayment(invoice.id, {
    amount: 1000,
    date: today(),
    method: "UPI",
    reference: "TEST",
  });
  assert.throws(
    () =>
      recordPayment(invoice.id, {
        amount: totals(invoice).total,
        date: today(),
      }),
    /outstanding/,
  );
  assert.throws(
    () => saveRecord("invoices", { ...invoice, discount: 10 }),
    /locked/,
  );
});
test("Recurring scheduler generates due invoices once and advances next date", () => {
  const before = getData().invoices.length;
  const count = runRecurring();
  assert.equal(count, 1);
  assert.equal(getData().invoices.length, before + 1);
  assert.equal(runRecurring(), 0);
  assert.equal(getData().invoices.length, before + 1);
});
test("Onboarding advances create a linked invoice and payment atomically", () => {
  const client = getData().clients[0];
  onboardClient(client.id, 2, { agreement: "Signed agreement #42" });
  onboardClient(client.id, 3, {
    amount: 2500,
    method: "Bank transfer",
    reference: "ADV-42",
  });
  const updated = getData().clients[0];
  assert.equal(updated.onboardingStep, 4);
  assert.ok(getData().invoices.some((i) => i.id === updated.advanceInvoiceId));
  assert.equal(
    getData().payments.find((p) => p.invoiceId === updated.advanceInvoiceId)
      .amount,
    2500,
  );
  assert.throws(
    () => onboardClient(client.id, 3, { amount: 2500 }),
    /already changed/,
  );
});

test("Employees cannot take ownership of another employee task", () => {
  const other = getData().tasks.find((t) => t.assignee === "emp1");
  previewUser("u5");
  assert.throws(
    () => saveRecord("tasks", { ...other, assignee: "emp2" }),
    /own records/,
  );
});
test("Financial history and pending payroll advances cannot be deleted", () => {
  assert.throws(() => deleteRecord("invoices", "inv1"), /draft/);
  const month = addMonths(today().slice(0, 8) + "01", -1).slice(0, 7);
  saveRecord("advances", { ...getData().advances[0], startMonth: month });
  runPayroll(month);
  assert.throws(() => deleteRecord("advances", "adv1"), /linked to payroll/);
});
test("Same-effective-date salary revisions use the latest structure", () => {
  const salary = getData().salary.find((s) => s.employeeId === "emp2");
  saveRecord("salary", { ...salary, basic: salary.basic + 5000 });
  const month = addMonths(today().slice(0, 8) + "01", -1).slice(0, 7);
  runPayroll(month);
  assert.equal(
    getData().payroll.find((p) => p.employeeId === "emp2").gross,
    55000,
  );
  assert.throws(() => runPayroll("2020-13"), /Choose/);
});
test("Failed multi-record transactions do not post a payment or audit entry", () => {
  const before = getData();
  const original = localStorage.setItem;
  localStorage.setItem = () => {
    throw Error("quota");
  };
  assert.throws(
    () =>
      recordPayment("inv1", {
        amount: 1,
        date: today(),
        method: "Cash",
        reference: "TEST",
      }),
    /storage is full/,
  );
  localStorage.setItem = original;
  assert.equal(getData().payments.length, before.payments.length);
  assert.equal(getData().audit.length, before.audit.length);
});
