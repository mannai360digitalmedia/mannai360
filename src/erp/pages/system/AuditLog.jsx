import { useState } from "react";
import { useErp } from "../../context/ErpAuthContext";
import PageHeading from "../../components/PageHeading";
import DataTable from "../../components/DataTable";
export default function AuditLog() {
  const { data } = useErp();
  const [module, setModule] = useState(""),
    [date, setDate] = useState("");
  return (
    <>
      <PageHeading
        title="Audit log"
        description="A read-only record of changes across your workspace."
      />
      <div className="erp-filterbar">
        <label>
          Module
          <select value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="">All modules</option>
            {[...new Set((data.audit || []).map((a) => a.module))]
              .sort()
              .map((m) => (
                <option key={m}>{m}</option>
              ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button
          className="button secondary"
          onClick={() => {
            setModule("");
            setDate("");
          }}
        >
          Clear filters
        </button>
      </div>
      <DataTable
        name="audit log"
        defaultSort={{ key: "timestamp", asc: false }}
        rows={(data.audit || []).filter(
          (a) =>
            (!module || a.module === module) &&
            (!date ||
              new Date(a.timestamp).toLocaleDateString("en-CA", {
                timeZone: "Asia/Kolkata",
              }) === date),
        )}
        filterKey="action"
        columns={[
          {
            key: "timestamp",
            label: "Timestamp",
            render: (r) =>
              new Date(r.timestamp).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              }),
          },
          { key: "user", label: "User" },
          { key: "action", label: "Action" },
          { key: "module", label: "Module" },
          { key: "detail", label: "Details" },
        ]}
      />
    </>
  );
}
