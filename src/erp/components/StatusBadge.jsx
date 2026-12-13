export default function StatusBadge({ status }) {
  const tone = [
    "Paid",
    "Approved",
    "Active",
    "Done",
    "Present",
    "Accepted",
    "Won",
  ].includes(status)
    ? "success"
    : ["Rejected", "Absent", "Overdue", "Lost", "High"].includes(status)
      ? "warning"
      : "info";
  return <span className={"erp-badge " + tone}>{status || "—"}</span>;
}
