import { useState } from "react";
import { Download } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { monthNow, money, totals, exportCsv, round } from "../../utils/format";
import PageHeading from "../../components/PageHeading";
import StatCard from "../../components/StatCard";
import DataTable from "../../components/DataTable";
export default function GstReport() {
  const { data } = useErp();
  const [month, setMonth] = useState(monthNow());
  const rows = (data.invoices || [])
    .filter((i) => i.date.startsWith(month) && i.status !== "Draft")
    .map((i) => {
      const client = data.clients?.find((c) => c.id === i.clientId),
        sum = totals(i);
      return {
        id: i.id,
        number: i.number,
        date: i.date,
        client: client?.name,
        gstin: client?.gstin || "Unregistered",
        type: client?.gstin ? "B2B" : "B2C",
        taxable: sum.taxable,
        cgst: sum.cgst,
        sgst: sum.sgst,
        igst: sum.igst,
        totalTax: sum.tax,
      };
    });
  const output = round(rows.reduce((s, r) => s + r.totalTax, 0)),
    input = round(
      (data.expenses || [])
        .filter((e) => e.date.startsWith(month) && e.status === "Approved")
        .reduce((s, e) => s + e.gst, 0),
    );
  return (
    <>
      <PageHeading
        title="GST report"
        description="A monthly view of outward supplies and eligible input tax."
      >
        <button
          className="button secondary"
          onClick={() =>
            exportCsv(
              "gst-" + month,
              rows.map(({ id, ...row }) => row),
            )
          }
          disabled={!rows.length}
        >
          <Download size={16} />
          Export CSV
        </button>
      </PageHeading>
      <div className="erp-filterbar">
        <label>
          Reporting month
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value || monthNow())}
          />
        </label>
      </div>
      <div className="erp-stat-grid">
        <StatCard label="Output tax" value={money(output)} />
        <StatCard label="Input tax credit" value={money(input)} />
        <StatCard
          label={
            output >= input ? "Net tax (illustrative)" : "Excess input credit"
          }
          value={money(Math.abs(output - input))}
        />
        <StatCard
          label="B2B / B2C invoices"
          value={
            rows.filter((r) => r.type === "B2B").length +
            " / " +
            rows.filter((r) => r.type === "B2C").length
          }
        />
      </div>
      <div className="erp-notice">
        GSTR-1 style working summary only. Input credit uses approved expense
        entries. This does not validate statutory eligibility, place of supply,
        HSN/SAC, filing thresholds, or offset rules.
      </div>
      <DataTable
        name="GST supplies"
        rows={rows}
        filterKey="type"
        columns={[
          { key: "number", label: "Invoice" },
          { key: "client", label: "Client" },
          { key: "gstin", label: "GSTIN" },
          { key: "type", label: "Supply" },
          {
            key: "taxable",
            label: "Taxable value",
            render: (r) => money(r.taxable),
          },
          { key: "cgst", label: "CGST", render: (r) => money(r.cgst) },
          { key: "sgst", label: "SGST", render: (r) => money(r.sgst) },
          { key: "igst", label: "IGST", render: (r) => money(r.igst) },
        ]}
      />
    </>
  );
}
