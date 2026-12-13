import { useState, useCallback } from "react";
import { CalendarPlus, UserPlus } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { convertLead, addFollowUp } from "../../services/erpApi";
import { money, today } from "../../utils/format";
import ResourcePage from "../../components/ResourcePage";
import StatCard from "../../components/StatCard";
import FormDrawer from "../../components/FormDrawer";
import RecordForm from "../../components/RecordForm";
import ConfirmDialog from "../../components/ConfirmDialog";
export default function LeadsFollowUps() {
  const { data, can, run } = useErp();
  const [stage, setStage] = useState("All"),
    [follow, setFollow] = useState(null),
    [converting, setConverting] = useState(null);
  const closeFollow = useCallback(() => setFollow(null), []),
    closeConvert = useCallback(() => setConverting(null), []);
  const leads = data.leads || [],
    current = leads.find((l) => l.id === follow);
  return (
    <ResourcePage
      name="leads"
      rows={leads.filter((l) => stage === "All" || l.status === stage)}
      extraActions={(row) => (
        <>
          {can("leads", "edit") && (
            <button
              className="icon-button"
              aria-label={"Follow up " + row.name}
              onClick={() => setFollow(row.id)}
            >
              <CalendarPlus size={16} />
            </button>
          )}
          {!row.clientId &&
            can("clients", "create") &&
            can("leads", "edit") && (
              <button
                className="icon-button"
                aria-label={"Convert " + row.name + " to client"}
                onClick={() => setConverting(row)}
              >
                <UserPlus size={16} />
              </button>
            )}
        </>
      )}
    >
      <div className="erp-stat-grid">
        <StatCard
          label="Open pipeline"
          value={money(
            leads
              .filter((l) => !["Won", "Lost"].includes(l.status))
              .reduce((s, l) => s + l.value, 0),
          )}
        />
        <StatCard
          label="Follow-ups due"
          value={
            leads.filter(
              (l) =>
                l.followUpDate <= today() &&
                !["Won", "Lost"].includes(l.status),
            ).length
          }
        />
        <StatCard
          label="Converted clients"
          value={leads.filter((l) => l.clientId).length}
        />
      </div>
      <div className="erp-tabs" aria-label="Lead pipeline">
        {[
          "All",
          "New",
          "Contacted",
          "Qualified",
          "Proposal",
          "Won",
          "Lost",
        ].map((s) => (
          <button
            key={s}
            className={s === stage ? "active" : ""}
            aria-pressed={s === stage}
            onClick={() => setStage(s)}
          >
            {s} ·{" "}
            {s === "All"
              ? leads.length
              : leads.filter((l) => l.status === s).length}
          </button>
        ))}
      </div>
      {leads.some(
        (l) => l.followUpDate <= today() && !["Won", "Lost"].includes(l.status),
      ) && (
        <div className="erp-notice">
          Follow-up reminders:{" "}
          {leads
            .filter(
              (l) =>
                l.followUpDate <= today() &&
                !["Won", "Lost"].includes(l.status),
            )
            .map((l) => l.name + " (" + l.followUpDate + ")")
            .join(" · ")}
        </div>
      )}
      {current && (
        <FormDrawer
          title={"Follow-ups · " + current.name}
          onClose={closeFollow}
        >
          <p>{current.notes}</p>
          {current.followUps.map((f) => (
            <div className="erp-followup" key={f.id}>
              <p>{f.notes}</p>
              <small>
                {f.date} · {f.user}
              </small>
            </div>
          ))}
          <RecordForm
            fields={[
              {
                name: "date",
                label: "Next follow-up date",
                type: "date",
                default: today,
              },
              { name: "notes", label: "Follow-up notes", type: "textarea" },
            ]}
            onSave={async (values) => {
              await run(
                () => addFollowUp(current.id, values),
                "Follow-up scheduled",
              );
              setFollow(null);
            }}
            submitLabel="Schedule follow-up"
          />
        </FormDrawer>
      )}
      {converting && (
        <ConfirmDialog
          title={"Convert " + converting.name + "?"}
          description="Create a linked client, mark this lead Won, and start the client onboarding checklist. This conversion can happen only once."
          onClose={closeConvert}
          onConfirm={async () => {
            try {
              await run(
                () => convertLead(converting.id),
                "Client created. Continue in Onboard Clients.",
              );
              setConverting(null);
            } catch {}
          }}
        />
      )}
    </ResourcePage>
  );
}
