import ResourcePage from "../../components/ResourcePage";
import { useErp } from "../../context/ErpAuthContext";
import { reviewRequest } from "../../services/erpApi";
export default function Expenses() {
  const { can, run } = useErp();
  return (
    <ResourcePage
      name="expenses"
      extraActions={(row) =>
        row.status === "Pending" &&
        can("expenses", "edit") && (
          <>
            <button
              className="button secondary"
              onClick={() =>
                run(
                  () => reviewRequest("expenses", row.id, "Approved"),
                  "Expense approved",
                ).catch(() => {})
              }
            >
              Approve
            </button>
            <button
              className="button secondary"
              onClick={() =>
                run(
                  () => reviewRequest("expenses", row.id, "Rejected"),
                  "Expense rejected",
                ).catch(() => {})
              }
            >
              Reject
            </button>
          </>
        )
      }
    />
  );
}
