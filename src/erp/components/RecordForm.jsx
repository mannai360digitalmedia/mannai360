import { useState } from "react";
import ContactPersons from "./ContactPersons";
import { useForm } from "react-hook-form";
import { useErp } from "../context/ErpAuthContext";
import { uploadImage } from "../services/erpApi";
export default function RecordForm({
  fields,
  initial = {},
  onSave,
  submitLabel = "Save changes",
}) {
  const { data, user } = useErp();
  const defaults = Object.fromEntries(
    fields.map((f) => [
      f.name,
      initial[f.name] ??
        (typeof f.default === "function" ? f.default() : f.default) ??
        (f.type === "checkbox"
          ? false
          : f.type === "number"
            ? 0
            : f.type === "select"
              ? Array.isArray(f.options)
                ? f.options[0]
                : ""
              : ""),
    ]),
  );
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: defaults });
  const [error, setError] = useState("");
  const employeeRole = user.role === "Employee";
  const optionsFor = (f) => {
    if (Array.isArray(f.options))
      return f.options.map((value) => ({ id: value, name: value }));
    if (f.options === "employees")
      return data.employeeOptions.filter(
        (e) => !employeeRole || e.id === user.employeeId,
      );
    if (f.options === "clients") return data.clientOptions;
    if (f.options === "tasks")
      return (data.tasks || []).map((t) => ({ id: t.id, name: t.title }));
    return [];
  };
  return (
    <form
      className="erp-form"
      onSubmit={handleSubmit(async (values) => {
        setError("");
        try {
          await onSave({ ...initial, ...values });
        } catch (e) {
          setError(e.message);
        }
      })}
    >
      {fields.map((f) => {
        const options = f.type === "select" ? optionsFor(f) : [];
        const Field = f.type === "contacts" ? "div" : "label";
        const rules = {
          required:
            !f.optional && f.type !== "checkbox" && f.type !== "image"
              ? "This field is required."
              : false,
          ...(f.type === "number"
            ? {
                valueAsNumber: true,
                min: {
                  value: f.min ?? 0,
                  message: "Value is below the allowed minimum.",
                },
                max: {
                  value: f.max ?? 1e10,
                  message: "Value is above the allowed maximum.",
                },
              }
            : {}),
          ...(f.pattern
            ? {
                pattern: {
                  value: new RegExp(f.pattern),
                  message: "Enter a valid " + f.label + ".",
                },
              }
            : {}),
          ...(f.type === "email"
            ? {
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email address.",
                },
              }
            : {}),
        };
        return (
          <Field
            key={f.name}
            className={
              (f.type === "textarea" ||
              f.type === "image" ||
              f.type === "contacts"
                ? "erp-full "
                : "") + (f.type === "checkbox" ? "erp-checkbox" : "")
            }
          >
            {f.type !== "checkbox" && (
              <span>
                {f.label}
                {f.optional ? " (optional)" : ""}
              </span>
            )}
            {f.type === "contacts" ? (
              <ContactPersons control={control} register={register} />
            ) : f.type === "select" ? (
              <select
                aria-label={f.label}
                {...register(f.name, rules)}
                aria-invalid={!!errors[f.name]}
              >
                <option value="">Select {f.label.toLowerCase()}</option>
                {options
                  .filter(
                    (o) =>
                      !(
                        employeeRole &&
                        f.name === "status" &&
                        ["Approved", "Rejected"].includes(o.id)
                      ),
                  )
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea
                aria-label={f.label}
                rows={3}
                {...register(f.name, rules)}
              />
            ) : f.type === "image" ? (
              <>
                {watch(f.name) && (
                  <img
                    className="erp-image-preview"
                    src={watch(f.name)}
                    alt={f.label + " preview"}
                  />
                )}
                <input
                  type="file"
                  aria-label={f.label}
                  accept="image/*"
                  onChange={async (e) => {
                    try {
                      if (e.target.files[0])
                        setValue(
                          f.name,
                          await uploadImage(
                            e.target.files[0],
                            f.name === "photo"
                              ? "employee"
                              : f.name === "logo"
                                ? "company"
                                : "expense",
                          ),
                        );
                      setError("");
                    } catch (err) {
                      setError(err.message);
                    }
                  }}
                />
                <small>Images up to 2 MB.</small>
                {watch(f.name) && (
                  <button type="button" onClick={() => setValue(f.name, "")}>
                    Remove image
                  </button>
                )}
              </>
            ) : (
              <input
                type={f.type}
                aria-label={f.label}
                step={f.step ?? (f.type === "number" ? 0.01 : undefined)}
                min={f.min ?? (f.type === "number" ? 0 : undefined)}
                max={f.max}
                {...register(f.name, rules)}
                aria-invalid={!!errors[f.name]}
              />
            )}
            {f.type === "checkbox" && <span>{f.label}</span>}
            {errors[f.name] && (
              <span className="erp-error" role="alert">
                {errors[f.name].message}
              </span>
            )}
          </Field>
        );
      })}
      {error && (
        <p role="alert" className="erp-error erp-full">
          {error}
        </p>
      )}
      <div className="erp-full">
        <button className="button" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
