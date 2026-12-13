import { Inbox } from "lucide-react";
export default function EmptyState({
  title = "Nothing here yet",
  description = "Add a record or adjust your filters to get started.",
}) {
  return (
    <div className="erp-empty">
      <Inbox size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
