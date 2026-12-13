import { useEffect, useRef } from "react";
import { Play, Pause } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { saveRecord, runRecurring } from "../../services/erpApi";
import { today } from "../../utils/format";
import ResourcePage from "../../components/ResourcePage";
export default function RecurringBilling() {
  const { data, can, run } = useErp();
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    if (
      can("recurring", "edit") &&
      can("invoices", "create") &&
      (data.recurring || []).some(
        (s) => s.status === "Active" && s.nextDate <= today(),
      )
    )
      run(() => runRecurring(), "Due recurring invoices generated").catch(
        () => {},
      );
  }, []);
  return (
    <ResourcePage
      name="recurring"
      extraActions={(row) =>
        can("recurring", "edit") && (
          <button
            className="icon-button"
            aria-label={
              (row.status === "Active" ? "Pause " : "Resume ") + row.description
            }
            onClick={() =>
              run(
                () =>
                  saveRecord("recurring", {
                    ...row,
                    status: row.status === "Active" ? "Paused" : "Active",
                  }),
                "Schedule updated",
              ).catch(() => {})
            }
          >
            {row.status === "Active" ? <Pause size={15} /> : <Play size={15} />}
          </button>
        )
      }
    >
      <div className="erp-notice">
        The mock scheduler runs when this page opens, and on demand below. It
        catches up due cycles (up to 36 per run) without duplicating invoices.
        It does not run while the app is closed.
      </div>
      {can("recurring", "edit") && can("invoices", "create") && (
        <button
          className="button secondary"
          style={{ marginBottom: 22 }}
          onClick={() =>
            run(
              () => runRecurring(),
              "Scheduler completed; invoices are up to date",
            ).catch(() => {})
          }
        >
          <Play size={15} />
          Run due schedules now
        </button>
      )}
    </ResourcePage>
  );
}
