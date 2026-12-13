import { useState } from "react";
import { Play, Printer, Check } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { runPayroll, markPayrollPaid } from "../../services/erpApi";
import { money, monthNow, addMonths, today } from "../../utils/format";
import PageHeading from "../../components/PageHeading";
import DataTable from "../../components/DataTable";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import PrintableDocument from "../../components/PrintableDocument";
export default function Payroll() {
  const { data, can, run } = useErp();
  const [month, setMonth] = useState(
      addMonths(today().slice(0, 8) + "01", -1).slice(0, 7),
    ),
    [print, setPrint] = useState(null);
  const rows = (data.payroll || []).filter((p) => p.month === month);
  return (
    <>
      <PageHeading
        title="Payroll"
        description="From attendance to payday, with every deduction accounted for."
      >
        {can("payroll", "create") && (
          <button
            className="button"
            onClick={() =>
              run(() => runPayroll(month), "Payroll generated").catch(() => {})
            }
          >
            <Play size={16} />
            Run payroll
          </button>
        )}
      </PageHeading>
      <div className="erp-filterbar">
        <label>
          Payroll month
          <input
            type="month"
            value={month}
            max={monthNow()}
            onChange={(e) => setMonth(e.target.value || monthNow())}
          />
        </label>
      </div>
      <div className="erp-notice">
        Demo policy: Monday–Friday workdays; approved leave is paid; unrecorded
        workdays and absences reduce pay. Current-month runs include the whole
        month. Salary structure effective by month-end is used. Finalized runs
        are immutable; advances post only when marked paid.
      </div>
      <div className="erp-stat-grid">
        <StatCard label="Employees in run" value={rows.length} />
        <StatCard
          label="Net payroll"
          value={money(rows.reduce((s, p) => s + p.net, 0))}
        />
        <StatCard
          label="Advance deductions"
          value={money(rows.reduce((s, p) => s + p.advanceTotal, 0))}
        />
        <StatCard
          label="Paid"
          value={rows.filter((p) => p.status === "Paid").length}
        />
      </div>
      <DataTable
        name="payroll"
        rows={rows}
        columns={[
          { key: "employeeName", label: "Employee" },
          { key: "paidDays", label: "Paid days" },
          { key: "gross", label: "Gross", render: (r) => money(r.gross) },
          {
            key: "lossOfPay",
            label: "Loss of pay",
            render: (r) => money(r.lossOfPay),
          },
          {
            key: "advanceTotal",
            label: "Advances",
            render: (r) => money(r.advanceTotal),
          },
          { key: "net", label: "Net pay", render: (r) => money(r.net) },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
        actions={(r) => (
          <>
            <button
              className="icon-button"
              aria-label={"Print payslip for " + r.employeeName}
              onClick={() => setPrint(r)}
            >
              <Printer size={16} />
            </button>
            {r.status !== "Paid" && can("payroll", "edit") && (
              <button
                className="button secondary"
                onClick={() =>
                  run(() => markPayrollPaid(r.id), "Payroll marked paid").catch(
                    () => {},
                  )
                }
              >
                <Check size={14} />
                Mark paid
              </button>
            )}
          </>
        )}
      />
      {print && (
        <PrintableDocument
          type="Payslip"
          document={print}
          onClose={() => setPrint(null)}
        >
          <h2>{print.employeeName}</h2>
          <p>
            Pay period: {print.month} · {print.paidDays} / {print.workingDays}{" "}
            paid days
          </p>
          <dl className="erp-document-totals">
            {[
              ["Gross salary", print.gross],
              ["Loss of pay", print.lossOfPay],
              ["Deductions", print.deductions],
              ["Advance repayment", print.advanceTotal],
              ["Net salary", print.net],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
          </dl>
          <p>Status: {print.status}</p>
        </PrintableDocument>
      )}
    </>
  );
}
