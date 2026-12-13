import { useState, useCallback } from "react";
import {
  Plus,
  Pencil,
  Printer,
  Wallet,
  Mail,
  Files,
  Trash2,
} from "lucide-react";
import { useErp } from "../context/ErpAuthContext";
import {
  saveRecord,
  deleteRecord,
  recordPayment,
  convertQuotation,
  mockEmailInvoice,
} from "../services/erpApi";
import {
  money,
  totals,
  paidAmount,
  invoiceStatus,
  today,
} from "../utils/format";
import PageHeading from "./PageHeading";
import DataTable from "./DataTable";
import StatusBadge from "./StatusBadge";
import FormDrawer from "./FormDrawer";
import DocumentForm from "./DocumentForm";
import RecordForm from "./RecordForm";
import PrintableDocument from "./PrintableDocument";
import ConfirmDialog from "./ConfirmDialog";
import StatCard from "./StatCard";
export default function DocumentsPage({ kind }) {
  const { data, can, run } = useErp();
  const quote = kind === "quotations",
    singular = quote ? "quotation" : "invoice";
  const [editing, setEditing] = useState(null),
    [print, setPrint] = useState(null),
    [payment, setPayment] = useState(null),
    [deleting, setDeleting] = useState(null),
    [conversion, setConversion] = useState(null);
  const closeEdit = useCallback(() => setEditing(null), []),
    closePay = useCallback(() => setPayment(null), []),
    closeDelete = useCallback(() => setDeleting(null), []),
    closeConvert = useCallback(() => setConversion(null), []);
  const rows = (data[kind] || []).map((row) => ({
    ...row,
    total: totals(row).total,
    paid: paidAmount(row, data.payments || []),
    status: quote ? row.status : invoiceStatus(row, data.payments || []),
  }));
  const source = (id) => data[kind].find((x) => x.id === id);
  return (
    <>
      <PageHeading
        title={quote ? "Quotations" : "Invoices"}
        description={
          quote
            ? "A clear proposal is the start of a great partnership."
            : "From delivered value to payments received."
        }
      >
        {can(kind, "create") && (
          <button className="button" onClick={() => setEditing({})}>
            <Plus size={16} />
            Create {singular}
          </button>
        )}
      </PageHeading>
      <div className="erp-stat-grid">
        <StatCard
          label={quote ? "Quoted value" : "Invoiced value"}
          value={money(rows.reduce((s, r) => s + r.total, 0))}
        />
        <StatCard
          label={quote ? "Accepted" : "Payments received"}
          value={
            quote
              ? rows.filter((r) => r.status === "Accepted").length
              : money(rows.reduce((s, r) => s + r.paid, 0))
          }
        />
        <StatCard
          label={quote ? "Awaiting response" : "Outstanding"}
          value={
            quote
              ? rows.filter((r) => r.status === "Sent").length
              : money(
                  rows
                    .filter((r) => r.status !== "Draft")
                    .reduce((s, r) => s + r.total - r.paid, 0),
                )
          }
        />
      </div>
      <DataTable
        name={kind}
        rows={rows}
        columns={[
          { key: "number", label: "Number" },
          {
            key: "clientId",
            label: "Client",
            value: (r) =>
              data.clientOptions.find((c) => c.id === r.clientId)?.name,
          },
          { key: "date", label: "Date" },
          { key: "dueDate", label: quote ? "Valid until" : "Due date" },
          { key: "total", label: "Total", render: (r) => money(r.total) },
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
              aria-label={"Print " + r.number}
              onClick={() => setPrint(source(r.id))}
            >
              <Printer size={15} />
            </button>
            {can(kind, "edit") &&
              (quote ? !source(r.id).invoiceId : r.paid === 0) && (
                <button
                  className="icon-button"
                  aria-label={"Edit " + r.number}
                  onClick={() => setEditing(source(r.id))}
                >
                  <Pencil size={15} />
                </button>
              )}
            {!quote && can(kind, "edit") && (
              <>
                <button
                  className="icon-button"
                  aria-label={"Payments for " + r.number}
                  onClick={() => setPayment(source(r.id))}
                >
                  <Wallet size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={"Mock email " + r.number}
                  onClick={() =>
                    run(
                      () => mockEmailInvoice(r.id),
                      "Mock email logged. No email was sent.",
                    ).catch(() => {})
                  }
                >
                  <Mail size={15} />
                </button>
              </>
            )}
            {quote &&
              r.status === "Accepted" &&
              !source(r.id).invoiceId &&
              can("invoices", "create") &&
              can("quotations", "edit") && (
                <button
                  className="icon-button"
                  aria-label={"Convert " + r.number + " to invoice"}
                  onClick={() => setConversion(r)}
                >
                  <Files size={15} />
                </button>
              )}
            {can(kind, "delete") && r.status === "Draft" && (
              <button
                className="icon-button"
                aria-label={"Delete " + r.number}
                onClick={() => setDeleting(r)}
              >
                <Trash2 size={15} />
              </button>
            )}
          </>
        )}
      />
      {editing && (
        <FormDrawer
          title={(editing.id ? "Edit " : "Create ") + singular}
          onClose={closeEdit}
          wide
        >
          <DocumentForm
            kind={kind}
            initial={editing}
            onSave={async (values) => {
              await run(() => saveRecord(kind, values));
              setEditing(null);
            }}
          />
        </FormDrawer>
      )}
      {print && (
        <PrintableDocument
          document={print}
          type={quote ? "Quotation" : "Invoice"}
          onClose={() => setPrint(null)}
        />
      )}
      {payment && (
        <FormDrawer title={"Payments · " + payment.number} onClose={closePay}>
          <p>
            Outstanding:{" "}
            {money(
              totals(payment).total - paidAmount(payment, data.payments || []),
            )}
          </p>
          {(data.payments || [])
            .filter((p) => p.invoiceId === payment.id)
            .map((p) => (
              <div className="erp-followup" key={p.id}>
                <p>
                  {money(p.amount)} · {p.method}
                </p>
                <small>
                  {p.date} · {p.reference}
                </small>
              </div>
            ))}
          {payment.status !== "Draft" &&
            totals(payment).total >
              paidAmount(payment, data.payments || []) && (
              <RecordForm
                fields={[
                  {
                    name: "amount",
                    label: "Payment amount (INR)",
                    type: "number",
                    min: 0.01,
                    max:
                      totals(payment).total -
                      paidAmount(payment, data.payments || []),
                  },
                  {
                    name: "date",
                    label: "Payment date",
                    type: "date",
                    default: today,
                  },
                  {
                    name: "method",
                    label: "Method",
                    type: "select",
                    options: ["Bank transfer", "UPI", "Cash", "Card"],
                  },
                  { name: "reference", label: "Reference", type: "text" },
                ]}
                onSave={async (values) => {
                  await run(
                    () => recordPayment(payment.id, values),
                    "Payment recorded",
                  );
                  setPayment(null);
                }}
                submitLabel="Record payment"
              />
            )}
          {payment.status === "Draft" && (
            <div className="erp-notice">
              Issue this draft invoice before recording payments.
            </div>
          )}
          {payment.emailLog?.map((log, i) => (
            <p key={i}>
              Mock email: {log.to} · {log.date}
            </p>
          ))}
        </FormDrawer>
      )}
      {deleting && (
        <ConfirmDialog
          onClose={closeDelete}
          onConfirm={async () => {
            try {
              await run(() => deleteRecord(kind, deleting.id), "Draft deleted");
              setDeleting(null);
            } catch {}
          }}
        />
      )}
      {conversion && (
        <ConfirmDialog
          title="Convert accepted quotation?"
          description="This creates a numbered invoice and retains the link to the quotation. A quotation can be converted only once."
          onClose={closeConvert}
          onConfirm={async () => {
            try {
              await run(
                () => convertQuotation(conversion.id),
                "Invoice created",
              );
              setConversion(null);
            } catch {}
          }}
        />
      )}
    </>
  );
}
