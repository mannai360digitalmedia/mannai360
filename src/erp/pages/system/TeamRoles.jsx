import { useState, useEffect } from "react";
import { useErp } from "../../context/ErpAuthContext";
import { roles, modules, actions } from "../../context/permissions";
import { savePermissions } from "../../services/erpApi";
import { labelFor } from "../../data/schemas";
import ResourcePage from "../../components/ResourcePage";
export default function TeamRoles() {
  const { permissions, can, run } = useErp();
  const [role, setRole] = useState("HR"),
    [draft, setDraft] = useState(() => structuredClone(permissions));
  useEffect(() => setDraft(structuredClone(permissions)), [permissions]);
  return (
    <ResourcePage
      name="users"
      after={
        <section className="erp-card" style={{ marginTop: 24 }}>
          <h2>Permission matrix</h2>
          <p>
            Control module access by role. Admin access is always retained.
            Employee ownership and approval restrictions still apply.
          </p>
          <div className="erp-filterbar">
            <label>
              Role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <button
              className="button"
              disabled={!can("users", "edit") || role === "Admin"}
              onClick={() =>
                run(
                  () => savePermissions(draft),
                  "Role permissions saved",
                ).catch(() => {})
              }
            >
              Save permissions
            </button>
          </div>
          <div className="erp-table-scroll">
            <table className="erp-permission-table">
              <thead>
                <tr>
                  <th>Module</th>
                  {actions.map((a) => (
                    <th key={a}>{labelFor(a)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modules.map((module) => (
                  <tr key={module}>
                    <td>{labelFor(module)}</td>
                    {actions.map((action) => (
                      <td key={action}>
                        <input
                          aria-label={role + " " + module + " " + action}
                          type="checkbox"
                          checked={
                            role === "Admin" ||
                            !!draft[role]?.[module]?.[action]
                          }
                          disabled={
                            role === "Admin" ||
                            !can("users", "edit") ||
                            (["audit", "dashboard", "reports", "gst"].includes(
                              module,
                            ) &&
                              action !== "view")
                          }
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setDraft((old) => {
                              const next = structuredClone(old);
                              next[role][module] ||= {};
                              next[role][module][action] = checked;
                              if (action !== "view" && checked)
                                next[role][module].view = true;
                              if (action === "view" && !checked)
                                for (const a of actions)
                                  next[role][module][a] = false;
                              return next;
                            });
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="erp-notice">
            Users sign in with their own email and password. Set an initial
            password when creating an account. Deactivation revokes access.
          </div>
        </section>
      }
    />
  );
}
