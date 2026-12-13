import { useErp } from "../../context/ErpAuthContext";
import { saveCompany } from "../../services/erpApi";
import PageHeading from "../../components/PageHeading";
import RecordForm from "../../components/RecordForm";
const fields = [
  { name: "name", label: "Company name", type: "text" },
  { name: "logo", label: "Company logo", type: "image", optional: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "address", label: "Registered address", type: "textarea" },
  {
    name: "gstin",
    label: "GSTIN",
    type: "text",
    pattern: "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$",
  },
  {
    name: "pan",
    label: "PAN",
    type: "text",
    pattern: "^[A-Z]{5}[0-9]{4}[A-Z]$",
  },
  { name: "bankName", label: "Bank name", type: "text" },
  { name: "accountNumber", label: "Account number", type: "text" },
  { name: "ifsc", label: "IFSC", type: "text" },
  { name: "invoicePrefix", label: "Invoice prefix", type: "text" },
  {
    name: "nextInvoice",
    label: "Next invoice number",
    type: "number",
    min: 1,
    step: 1,
  },
  { name: "currency", label: "Currency", type: "select", options: ["INR"] },
  { name: "financialYear", label: "Financial year", type: "text" },
  { name: "terms", label: "Default terms & conditions", type: "textarea" },
];
export default function CompanySettings() {
  const { data, can, run } = useErp();
  return (
    <>
      <PageHeading
        title="Company settings"
        description="The details that make every document yours."
      />
      <div className="erp-notice">
        These settings apply to ERP documents only. Public website settings
        remain in the website admin panel. Keep invoice numbering above
        previously issued numbers.
      </div>
      <section className="erp-card">
        <fieldset
          disabled={!can("settings", "edit")}
          style={{ border: 0, padding: 0 }}
        >
          <RecordForm
            fields={fields}
            initial={data.company}
            onSave={(values) =>
              run(() => saveCompany(values), "Company settings saved")
            }
          />
        </fieldset>
      </section>
    </>
  );
}
