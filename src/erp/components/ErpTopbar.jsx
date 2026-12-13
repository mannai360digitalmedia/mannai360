import { useState } from "react";
import { Modal, Button, Input } from "../../components/UI";
import { changePassword } from "../../services/auth";
import { Menu, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useErp } from "../context/ErpAuthContext";
import { dateLabel, today } from "../utils/format";
export default function ErpTopbar({ onMenu }) {
  const { user } = useErp();
  const [account, setAccount] = useState(false),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <header className="erp-topbar">
      <div className="row">
        <button
          className="icon-button erp-mobile-menu"
          aria-label="Open ERP navigation"
          onClick={onMenu}
        >
          <Menu size={19} />
        </button>
        <span className="erp-workspace-label">Your business, connected.</span>
      </div>
      <div className="row">
        <span className="erp-top-date">{dateLabel(today())}</span>
        <button
          className="erp-role-switch"
          onClick={() => setAccount(true)}
          aria-label="Account and password"
        >
          {user.name} · {user.role}
        </button>
        <Link className="icon-button" to="/" aria-label="Open public website">
          <ExternalLink size={17} />
        </Link>
      </div>
      {account && (
        <Modal title="Account password" onClose={() => setAccount(false)}>
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              const values = new FormData(e.currentTarget);
              if (values.get("next") !== values.get("confirm")) {
                setError("New passwords do not match.");
                return;
              }
              setSaving(true);
              setError("");
              try {
                await changePassword(values.get("current"), values.get("next"));
              } catch (err) {
                setError(err.message);
              } finally {
                setSaving(false);
              }
            }}
          >
            <p>Changing your password signs out all your sessions.</p>
            <Input
              label="Current password"
              name="current"
              type="password"
              autoComplete="current-password"
              required
            />
            <Input
              label="New password"
              name="next"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />
            <Input
              label="Confirm new password"
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />
            {error && <p role="alert">{error}</p>}
            <Button disabled={saving}>
              {saving ? "Updating…" : "Update password"}
            </Button>
          </form>
        </Modal>
      )}
    </header>
  );
}
