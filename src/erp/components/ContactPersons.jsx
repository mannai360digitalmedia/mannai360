import { useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
export default function ContactPersons({ control, register }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "contactPersons",
  });
  return (
    <div className="erp-contact-persons">
      {fields.map((person, index) => (
        <div className="erp-contact-person" key={person.id}>
          <label>
            Name
            <input
              aria-label={"Contact " + (index + 1) + " name"}
              {...register("contactPersons." + index + ".name", {
                required: true,
              })}
              required
            />
          </label>
          <label>
            Email
            <input
              aria-label={"Contact " + (index + 1) + " email"}
              type="email"
              {...register("contactPersons." + index + ".email", {
                required: true,
              })}
              required
            />
          </label>
          <label>
            Role
            <input
              aria-label={"Contact " + (index + 1) + " role"}
              {...register("contactPersons." + index + ".role")}
            />
          </label>
          <label>
            Phone
            <input
              aria-label={"Contact " + (index + 1) + " phone"}
              {...register("contactPersons." + index + ".phone")}
            />
          </label>
          <button
            type="button"
            className="button secondary"
            onClick={() => remove(index)}
            aria-label={"Remove contact " + (index + 1)}
          >
            <Trash2 size={14} />
            Remove contact
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button secondary"
        onClick={() => append({ name: "", email: "", phone: "", role: "" })}
      >
        <Plus size={14} />
        Add contact person
      </button>
    </div>
  );
}
