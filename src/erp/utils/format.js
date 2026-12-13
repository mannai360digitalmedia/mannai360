export const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
export const round = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const monthNow = () => today().slice(0, 7);
export const dateLabel = (value) =>
  value
    ? new Date(
        value.length === 10 ? value + "T12:00:00" : value,
      ).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export function addMonths(date, count) {
  const [y, m, d] = date.split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1 + count + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + count, Math.min(d, end)))
    .toISOString()
    .slice(0, 10);
}
export function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return Array.from(
    { length: new Date(y, m, 0).getDate() },
    (_, i) => month + "-" + String(i + 1).padStart(2, "0"),
  );
}
export const workdays = (month) =>
  daysInMonth(month).filter(
    (date) => ![0, 6].includes(new Date(date + "T12:00:00").getDay()),
  );
export function dateRange(start, end) {
  if (end < start) return [];
  const list = [];
  let d = new Date(start + "T12:00:00Z");
  while (d.toISOString().slice(0, 10) <= end && list.length < 370) {
    list.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return list;
}
// Calculate tax on discounted line amounts, with rounding at each line.
export function totals(doc) {
  let subtotal = 0,
    taxable = 0,
    tax = 0;
  for (const line of doc.items || []) {
    const base = round(Number(line.qty) * Number(line.rate));
    const net = round(base * (1 - Number(doc.discount || 0) / 100));
    subtotal += base;
    taxable += net;
    tax += round((net * Number(line.gst || 0)) / 100);
  }
  subtotal = round(subtotal);
  taxable = round(taxable);
  tax = round(tax);
  const cgst = doc.taxType === "Interstate" ? 0 : round(tax / 2);
  return {
    subtotal,
    discount: round(subtotal - taxable),
    taxable,
    tax,
    cgst,
    sgst: doc.taxType === "Interstate" ? 0 : round(tax - cgst),
    igst: doc.taxType === "Interstate" ? tax : 0,
    total: round(taxable + tax),
  };
}
export const paidAmount = (invoice, payments) =>
  round(
    payments
      .filter((p) => p.invoiceId === invoice.id)
      .reduce((s, p) => s + Number(p.amount), 0),
  );
export function invoiceStatus(invoice, payments) {
  if (invoice.status === "Draft") return "Draft";
  const remaining = round(
    totals(invoice).total - paidAmount(invoice, payments),
  );
  if (remaining <= 0) return "Paid";
  if (invoice.dueDate < today()) return "Overdue";
  return paidAmount(invoice, payments) > 0 ? "Partial" : "Unpaid";
}
export function csvText(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const escape = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@\-\t\r]/, (value) => "'" + value)
      .replaceAll('"', '""') +
    '"';
  return [
    keys.map(escape).join(","),
    ...rows.map((row) => keys.map((k) => escape(row[k])).join(",")),
  ].join("\r\n");
}
export function exportCsv(name, rows) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csvText(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const ones = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];
function words(n) {
  if (n < 20) return ones[n];
  if (n < 100)
    return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  for (const [unit, label] of [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [100, "Hundred"],
  ])
    if (n >= unit)
      return (
        words(Math.floor(n / unit)) +
        " " +
        label +
        (n % unit ? " " + words(n % unit) : "")
      );
}
export function numberToWords(amount) {
  const paise = Math.round(Number(amount) * 100);
  return (
    (words(Math.floor(paise / 100)) || "Zero") +
    " Rupees" +
    (paise % 100 ? " and " + words(paise % 100) + " Paise" : "") +
    " Only"
  );
}
