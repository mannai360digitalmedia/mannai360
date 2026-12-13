import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { money, today, monthNow, exportCsv } from "../../utils/format";
import PageHeading from "../../components/PageHeading";
import StatCard from "../../components/StatCard";
import DataTable from "../../components/DataTable";
import PrintableDocument from "../../components/PrintableDocument";
export default function ReportsPnL() {
  const { data } = useErp();
  const [start, setStart] = useState(monthNow() + "-01"),
    [end, setEnd] = useState(today()),
    [print, setPrint] = useState(false);
  const within = (date) => date >= start && date <= end;
  const income = (data.payments || [])
    .filter((p) => within(p.date))
    .reduce((s, p) => s + p.amount, 0);
  const expenses = (data.expenses || []).filter(
    (e) => within(e.date) && e.status === "Approved",
  );
  const payroll = (data.payroll || [])
    .filter((p) => p.status === "Paid" && within(p.paidDate || p.date))
    .reduce((s, p) => s + p.net + p.advanceTotal, 0);
  const total = expenses.reduce((s, e) => s + e.amount + e.gst, 0) + payroll;
  const categories = [...new Set(expenses.map((e) => e.category))].map(
    (category) => ({
      id: category,
      category,
      amount: expenses
        .filter((e) => e.category === category)
        .reduce((s, e) => s + e.amount + e.gst, 0),
    }),
  );
  if (payroll)
    categories.push({
      id: "payroll",
      category: "Payroll (including advance recovery)",
      amount: payroll,
    });
  return (
    <>
      <PageHeading
        title="Reports & P&L"
        description="Understand the numbers behind your next move."
      >
        <button
          className="button secondary"
          disabled={end < start}
          onClick={() =>
            exportCsv("profit-loss", [
              {
                Period: start + " to " + end,
                Income: income,
                Expenses: total,
                Profit: income - total,
              },
              ...categories.map((c) => ({
                Period: c.category,
                Income: 0,
                Expenses: c.amount,
                Profit: -c.amount,
              })),
            ])
          }
        >
          <Download size={16} />
          Export CSV
        </button>
        <button
          className="button"
          disabled={end < start}
          onClick={() => setPrint(true)}
        >
          <Printer size={16} />
          Print / PDF
        </button>
      </PageHeading>
      <div className="erp-filterbar">
        <label>
          From
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            min={start}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
      </div>
      {end < start ? (
        <p role="alert" className="erp-notice">
          Choose an end date on or after the start date.
        </p>
      ) : (
        <>
          <div className="erp-stat-grid">
            <StatCard
              label="Income received"
              value={money(income)}
              note="Payments received in this period"
            />
            <StatCard
              label="Total expenses"
              value={money(total)}
              note="Approved expenses + paid payroll"
            />
            <StatCard
              label={
                income - total >= 0 ? "Operating surplus" : "Operating deficit"
              }
              value={money(income - total)}
              note="Cash-based management report"
            />
          </div>
          <div className="erp-notice">
            Demo management view: receipts and approved expenses include GST;
            paid payroll includes recovered advances. This is not a statutory
            accrual P&L or tax filing.
          </div>
          <DataTable
            name="expense categories"
            rows={categories}
            filterKey={null}
            columns={[
              { key: "category", label: "Category" },
              {
                key: "amount",
                label: "Expense",
                render: (r) => money(r.amount),
              },
            ]}
          />
        </>
      )}
      {print && (
        <PrintableDocument
          type="Profit & loss"
          document={{ date: today() }}
          onClose={() => setPrint(false)}
        >
          <h3>
            {start} to {end}
          </h3>
          <p>Cash-based management report · GST included</p>
          <dl className="erp-document-totals">
            {[
              ["Income", income],
              ["Expenses", total],
              ["Surplus / deficit", income - total],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
          </dl>
          {categories.map((c) => (
            <p key={c.id}>
              {c.category}: {money(c.amount)}
            </p>
          ))}
        </PrintableDocument>
      )}
    </>
  );
}
