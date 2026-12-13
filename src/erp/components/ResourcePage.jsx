import { useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import { useErp } from "../context/ErpAuthContext";
import { schemas, labelFor } from "../data/schemas";
import { saveRecord, deleteRecord } from "../services/erpApi";
import {
  money,
  dateLabel,
  totals,
  paidAmount,
  addMonths,
} from "../utils/format";
import PageHeading from "./PageHeading";
import DataTable from "./DataTable";
import StatusBadge from "./StatusBadge";
import FormDrawer from "./FormDrawer";
import ConfirmDialog from "./ConfirmDialog";
import RecordForm from "./RecordForm";
const monetary = [
  "salary",
  "basic",
  "hra",
  "allowances",
  "deductions",
  "amount",
  "value",
  "monthlyDeduction",
  "repaid",
  "balance",
  "outstanding",
];
export function recordValue(data, row, key) {
  if (["employeeId", "assignee", "assignedTo"].includes(key))
    return (
      data.employeeOptions.find((e) => e.id === row[key])?.name || row[key]
    );
  if (key === "clientId")
    return data.clientOptions.find((e) => e.id === row[key])?.name || row[key];
  if (key === "balance") return Number(row.amount) - Number(row.repaid || 0);
  if (key === "outstanding")
    return (data.invoices || [])
      .filter((i) => i.clientId === row.id && i.status !== "Draft")
      .reduce(
        (s, i) => s + totals(i).total - paidAmount(i, data.payments || []),
        0,
      );
  return row[key];
}
export function Details({ name, row }) {
  const { data } = useErp();
  return (
    <>
      {row.photo && (
        <img className="erp-image-preview" src={row.photo} alt={row.name} />
      )}
      <dl className="erp-detail-list">
        {(schemas[name]?.fields || [])
          .filter(
            (f) =>
              f.type !== "image" &&
              f.type !== "contacts" &&
              f.type !== "password",
          )
          .map((f) => (
            <div key={f.name}>
              <dt>{f.label}</dt>
              <dd>
                {monetary.includes(f.name) ? (
                  money(recordValue(data, row, f.name))
                ) : f.type === "url" &&
                  /^https?:\/\//.test(row[f.name] || "") ? (
                  <a href={row[f.name]} target="_blank" rel="noreferrer">
                    {row[f.name]}
                  </a>
                ) : (
                  String(recordValue(data, row, f.name) ?? "—")
                )}
              </dd>
            </div>
          ))}
      </dl>
      {row.receipt && (
        <a href={row.receipt} download="receipt">
          <img
            className="erp-image-preview"
            src={row.receipt}
            alt="Uploaded receipt"
          />
          Download receipt
        </a>
      )}
      {row.history?.length > 0 && (
        <>
          <h3>Revision history</h3>
          {row.history.map((h, i) => (
            <div className="erp-followup" key={i}>
              <p>
                {dateLabel(h.effectiveDate)} ·{" "}
                {money(h.basic + h.hra + h.allowances)} gross
              </p>
              <small>
                Revised on {dateLabel(h.date)} · Deductions{" "}
                {money(h.deductions)}
              </small>
            </div>
          ))}
        </>
      )}
      {name === "advances" && (
        <>
          <h3>Repayment schedule</h3>
          <p>
            {money(row.amount - (row.repaid || 0))} remaining ·{" "}
            {Math.ceil((row.amount - (row.repaid || 0)) / row.monthlyDeduction)}{" "}
            installments of up to {money(row.monthlyDeduction)}, from{" "}
            {row.startMonth}. Repayments post when payroll is marked paid.
          </p>
          <table>
            <thead>
              <tr>
                <th>Planned month</th>
                <th>Installment</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(
                {
                  length: Math.min(
                    36,
                    Math.ceil(row.amount / row.monthlyDeduction),
                  ),
                },
                (_, i) => (
                  <tr key={i}>
                    <td>{addMonths(row.startMonth + "-01", i).slice(0, 7)}</td>
                    <td>
                      {money(
                        Math.min(
                          row.monthlyDeduction,
                          row.amount - i * row.monthlyDeduction,
                        ),
                      )}
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
          <small>
            Planned schedule, up to 36 installments shown. Actual deductions
            depend on available payroll.
          </small>
          {(row.repayments || []).map((repayment, i) => (
            <div className="erp-followup" key={i}>
              Paid {money(repayment.amount)} · Payroll {repayment.month} ·{" "}
              {repayment.date}
            </div>
          ))}
        </>
      )}
      {name === "clients" && (
        <>
          {row.contactPersons?.length > 0 && (
            <>
              <h3>Additional contacts</h3>
              {row.contactPersons.map((person, i) => (
                <div className="erp-followup" key={i}>
                  <strong>{person.name}</strong>
                  <p>
                    {person.role} · {person.email}
                    <br />
                    {person.phone}
                  </p>
                </div>
              ))}
            </>
          )}
          <h3>Linked documents</h3>
          <p>Outstanding: {money(recordValue(data, row, "outstanding"))}</p>
          {(data.quotations || [])
            .filter((q) => q.clientId === row.id)
            .map((q) => (
              <div className="erp-followup" key={q.id}>
                {q.number} · {q.status} · {money(totals(q).total)}
              </div>
            ))}
          {(data.invoices || [])
            .filter((i) => i.clientId === row.id)
            .map((i) => (
              <div className="erp-followup" key={i.id}>
                {i.number} · {money(totals(i).total)}
                <p>Payments: {money(paidAmount(i, data.payments || []))}</p>
              </div>
            ))}
        </>
      )}
    </>
  );
}
export default function ResourcePage({
  name,
  children,
  rows: customRows,
  extraActions,
  after,
  description,
  newRecordValues = {},
}) {
  const { data, can, run } = useErp(),
    config = schemas[name];
  const [editing, setEditing] = useState(null),
    [deleting, setDeleting] = useState(null),
    [view, setView] = useState(null);
  const closeEdit = useCallback(() => setEditing(null), []),
    closeDelete = useCallback(() => setDeleting(null), []),
    closeView = useCallback(() => setView(null), []);
  const rows = customRows || data[name] || [];
  const columns = config.columns.map((key) => ({
    key,
    label: labelFor(key),
    value: (row) => recordValue(data, row, key),
    render: (row) =>
      key === "status" ? (
        <StatusBadge status={row[key]} />
      ) : monetary.includes(key) ? (
        money(recordValue(data, row, key))
      ) : key === "active" ? (
        row.active ? (
          "Active"
        ) : (
          "Inactive"
        )
      ) : (
        recordValue(data, row, key) || "—"
      ),
  }));
  return (
    <>
      <PageHeading
        title={config.title}
        description={description || config.description}
      >
        {can(name, "create") && (
          <button
            className="button"
            onClick={() => setEditing({ ...newRecordValues })}
          >
            <Plus size={16} />
            Add {config.singular}
          </button>
        )}
      </PageHeading>
      {children}
      <DataTable
        name={config.title.toLowerCase()}
        rows={rows}
        columns={columns}
        filterKey={
          config.columns.includes("status")
            ? "status"
            : name === "salary"
              ? "employeeId"
              : name === "users"
                ? "role"
                : null
        }
        actions={(row) => (
          <>
            <button
              className="icon-button"
              aria-label={"View " + (row.name || row.title || config.singular)}
              onClick={() => setView(row)}
            >
              <Eye size={15} />
            </button>
            {can(name, "edit") && (
              <button
                className="icon-button"
                aria-label={
                  "Edit " + (row.name || row.title || config.singular)
                }
                onClick={() => setEditing(row)}
              >
                <Pencil size={15} />
              </button>
            )}
            {can(name, "delete") && (
              <button
                className="icon-button"
                aria-label={
                  "Delete " + (row.name || row.title || config.singular)
                }
                onClick={() => setDeleting(row)}
              >
                <Trash2 size={15} />
              </button>
            )}
            {extraActions?.(row)}
          </>
        )}
      />
      {after}
      {editing && (
        <FormDrawer
          title={(editing.id ? "Edit " : "Add ") + config.singular}
          onClose={closeEdit}
        >
          <RecordForm
            fields={config.fields}
            initial={editing}
            onSave={async (values) => {
              await run(() => saveRecord(name, values));
              setEditing(null);
            }}
          />
        </FormDrawer>
      )}
      {view && (
        <FormDrawer
          title={view.name || view.title || config.title + " details"}
          onClose={closeView}
        >
          <Details name={name} row={view} />
        </FormDrawer>
      )}
      {deleting && (
        <ConfirmDialog
          onClose={closeDelete}
          onConfirm={async () => {
            try {
              await run(
                () => deleteRecord(name, deleting.id),
                "Record deleted",
              );
              setDeleting(null);
            } catch {}
          }}
        />
      )}
    </>
  );
}
