import { useState, useCallback } from "react";
import { Check, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useErp } from "../../context/ErpAuthContext";
import { onboardClient } from "../../services/erpApi";
import { schemas } from "../../data/schemas";
import { today } from "../../utils/format";
import PageHeading from "../../components/PageHeading";
import DataTable from "../../components/DataTable";
import StatusBadge from "../../components/StatusBadge";
import FormDrawer from "../../components/FormDrawer";
import RecordForm from "../../components/RecordForm";
const steps = [
  "Details",
  "Requirements",
  "Agreement",
  "Advance payment",
  "Kickoff",
];
export default function OnboardClients() {
  const { data, can, run } = useErp();
  const [selected, setSelected] = useState(null);
  const close = useCallback(() => setSelected(null), []);
  const client = data.clients?.find((c) => c.id === selected),
    step = client?.onboardingStep || 0;
  const fields =
    step === 0
      ? schemas.clients.fields.filter((f) => f.name !== "status")
      : step === 1
        ? [
            {
              name: "requirements",
              label: "Project requirements & scope",
              type: "textarea",
            },
          ]
        : step === 2
          ? [
              {
                name: "agreement",
                label: "Signed agreement reference / URL",
                type: "textarea",
              },
            ]
          : step === 3
            ? [
                {
                  name: "amount",
                  label: "Advance received (INR)",
                  type: "number",
                  min: 0.01,
                },
                {
                  name: "method",
                  label: "Payment method",
                  type: "select",
                  options: ["Bank transfer", "UPI", "Cash", "Card"],
                },
                { name: "reference", label: "Payment reference", type: "text" },
              ]
            : [
                {
                  name: "kickoffDate",
                  label: "Kickoff date",
                  type: "date",
                  default: today,
                },
              ];
  return (
    <>
      <PageHeading
        title="Onboard Clients"
        description="A thoughtful beginning for every new partnership."
      >
        <Link className="button secondary" to="/admin/erp/clients">
          <UserPlus size={16} />
          Manage clients
        </Link>
      </PageHeading>
      <DataTable
        name="onboarding clients"
        rows={(data.clients || []).map((c) => ({
          ...c,
          status: c.onboardingStep === 5 ? "Completed" : "In progress",
        }))}
        columns={[
          { key: "name", label: "Client" },
          { key: "contact", label: "Contact" },
          {
            key: "onboardingStep",
            label: "Progress",
            value: (r) => r.onboardingStep || 0,
            render: (r) => (
              <div>
                <small>{Math.min(r.onboardingStep || 0, 5)} / 5 steps</small>
                <div className="erp-progress">
                  <span style={{ width: (r.onboardingStep || 0) * 20 + "%" }} />
                </div>
              </div>
            ),
          },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
        actions={(r) =>
          can("onboarding", "edit") && (
            <button
              className="button secondary"
              onClick={() => setSelected(r.id)}
            >
              {r.onboardingStep === 5
                ? "View checklist"
                : "Continue onboarding"}
            </button>
          )
        }
      />
      {client && (
        <FormDrawer title={"Onboard " + client.name} onClose={close}>
          <div className="erp-onboarding-steps">
            {steps.map((s, i) => (
              <span className={i < step ? "done" : ""} key={s}>
                {i < step ? "✓ " : ""}
                {s}
              </span>
            ))}
          </div>
          {step < 5 ? (
            <>
              <h3>{steps[step]}</h3>
              {step === 3 && (
                <div className="erp-notice">
                  This records an actual demo payment and creates a linked
                  zero-tax advance invoice. Confirm advance tax treatment before
                  real use.
                </div>
              )}
              <RecordForm
                key={step}
                fields={fields}
                initial={client}
                onSave={async (values) => {
                  await run(
                    () => onboardClient(client.id, step, values),
                    "Onboarding step completed",
                  );
                }}
                submitLabel={
                  step === 4 ? "Complete onboarding" : "Save & continue"
                }
              />
            </>
          ) : (
            <div className="erp-empty">
              <Check size={32} />
              <h3>Ready for a great partnership.</h3>
              <p>
                Requirements captured · Agreement recorded · Advance payment
                linked · Kickoff {client.kickoffDate}
              </p>
            </div>
          )}
        </FormDrawer>
      )}
    </>
  );
}
