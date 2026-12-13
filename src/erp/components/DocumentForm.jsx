import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { useErp } from "../context/ErpAuthContext";
import { today, addMonths, totals, money } from "../utils/format";
export default function DocumentForm({ kind, initial = {}, onSave }) {
  const { data } = useErp();
  const [error, setError] = useState("");
  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      clientId: "",
      date: today(),
      dueDate: addMonths(today(), 1),
      discount: 0,
      taxType: "Intrastate",
      terms: data.company.terms,
      status: "Draft",
      items: [{ description: "", qty: 1, rate: 0, gst: 18 }],
      ...initial,
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const sum = totals(watch());
  return (
    <form
      className="erp-form"
      onSubmit={handleSubmit(async (values) => {
        try {
          setError("");
          await onSave({ ...initial, ...values });
        } catch (e) {
          setError(e.message);
        }
      })}
    >
      <label>
        Client
        <select
          aria-label="Client"
          {...register("clientId", { required: true })}
        >
          <option value="">Choose a client</option>
          {data.clientOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.clientId && (
          <span role="alert" className="erp-error">
            Select a client.
          </span>
        )}
      </label>
      <label>
        Status
        <select aria-label="Status" {...register("status")}>
          {(kind === "quotations"
            ? ["Draft", "Sent", "Accepted", "Rejected"]
            : ["Draft", "Issued"]
          ).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Document date
        <input type="date" {...register("date", { required: true })} />
      </label>
      <label>
        {kind === "quotations" ? "Valid until" : "Due date"}
        <input type="date" {...register("dueDate", { required: true })} />
      </label>
      <label>
        Tax treatment
        <select aria-label="Tax treatment" {...register("taxType")}>
          <option>Intrastate</option>
          <option>Interstate</option>
        </select>
      </label>
      <label>
        Discount (%)
        <input
          type="number"
          min="0"
          max="100"
          step=".01"
          {...register("discount", { valueAsNumber: true, min: 0, max: 100 })}
        />
      </label>
      <div className="erp-line-items">
        <h3>Line items</h3>
        {fields.map((line, index) => (
          <div className="erp-line-item" key={line.id}>
            <label>
              Description
              <input
                {...register("items." + index + ".description", {
                  required: true,
                })}
                required
              />
            </label>
            <label>
              Qty
              <input
                type="number"
                min=".01"
                step=".01"
                {...register("items." + index + ".qty", {
                  valueAsNumber: true,
                  min: 0.01,
                  required: true,
                })}
                required
              />
            </label>
            <label>
              Rate (INR)
              <input
                type="number"
                min="0"
                step=".01"
                {...register("items." + index + ".rate", {
                  valueAsNumber: true,
                  min: 0,
                  required: true,
                })}
                required
              />
            </label>
            <label>
              GST %
              <input
                type="number"
                min="0"
                max="28"
                step=".01"
                {...register("items." + index + ".gst", {
                  valueAsNumber: true,
                  min: 0,
                  max: 28,
                  required: true,
                })}
                required
              />
            </label>
            <button
              type="button"
              className="icon-button"
              aria-label={"Remove item " + (index + 1)}
              disabled={fields.length === 1}
              onClick={() => remove(index)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button secondary"
          onClick={() => append({ description: "", qty: 1, rate: 0, gst: 18 })}
        >
          <Plus size={15} />
          Add line item
        </button>
      </div>
      <label className="erp-full">
        Terms & conditions
        <textarea rows={3} {...register("terms", { required: true })} />
      </label>
      <dl className="erp-document-totals erp-full">
        {[
          ["Subtotal", sum.subtotal],
          ["Discount", sum.discount],
          ["CGST", sum.cgst],
          ["SGST", sum.sgst],
          ["IGST", sum.igst],
          ["Total", sum.total],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{money(value)}</dd>
          </div>
        ))}
      </dl>
      {error && (
        <p className="erp-error erp-full" role="alert">
          {error}
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p className="erp-error erp-full" role="alert">
          Complete all required document fields with valid values.
        </p>
      )}
      <button className="button" disabled={isSubmitting}>
        {isSubmitting
          ? "Saving…"
          : "Save " + (kind === "quotations" ? "quotation" : "invoice")}
      </button>
    </form>
  );
}
