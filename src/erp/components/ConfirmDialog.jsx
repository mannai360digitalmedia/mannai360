import FormDrawer from "./FormDrawer";
export default function ConfirmDialog({
  title = "Delete record?",
  description = "This action cannot be undone. Linked records must be retained.",
  onConfirm,
  onClose,
}) {
  return (
    <FormDrawer title={title} onClose={onClose}>
      <p>{description}</p>
      <div className="row">
        <button className="button secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="button" onClick={onConfirm}>
          Confirm
        </button>
      </div>
    </FormDrawer>
  );
}
