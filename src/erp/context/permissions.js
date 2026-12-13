export const roles = ["Admin", "HR", "Accounts", "Sales", "Employee"];
export const modules = [
  "dashboard",
  "reports",
  "employees",
  "attendance",
  "timesheets",
  "leave",
  "payroll",
  "salary",
  "advances",
  "products",
  "tasks",
  "monthly",
  "shoots",
  "leads",
  "onboarding",
  "clients",
  "quotations",
  "invoices",
  "recurring",
  "expenses",
  "gst",
  "settings",
  "users",
  "audit",
];
export const actions = ["view", "create", "edit", "delete"];
const access = {
  HR: [
    "dashboard",
    "employees",
    "attendance",
    "timesheets",
    "leave",
    "payroll",
    "salary",
    "advances",
    "products",
    "tasks",
  ],
  Accounts: [
    "dashboard",
    "reports",
    "payroll",
    "salary",
    "advances",
    "clients",
    "quotations",
    "invoices",
    "recurring",
    "expenses",
    "gst",
  ],
  Sales: [
    "dashboard",
    "products",
    "tasks",
    "leads",
    "onboarding",
    "clients",
    "quotations",
    "invoices",
  ],
  Employee: [
    "dashboard",
    "attendance",
    "timesheets",
    "leave",
    "tasks",
    "products",
  ],
};
export function defaultPermissions() {
  return Object.fromEntries(
    roles.map((role) => [
      role,
      Object.fromEntries(
        modules.map((module) => [
          module,
          Object.fromEntries(
            actions.map((action) => [
              action,
              role === "Admin" ||
                ((access[role] || []).includes(module) &&
                  !["audit", "reports", "dashboard", "gst"].includes(module) &&
                  (role !== "Employee" ||
                    (["attendance", "timesheets", "leave", "tasks"].includes(
                      module,
                    ) &&
                      action !== "delete"))) ||
                (action === "view" && (access[role] || []).includes(module)),
            ]),
          ),
        ]),
      ),
    ]),
  );
}
export const canAccess = (data, user, module, action = "view") =>
  !!user &&
  user.active !== false &&
  (user.role === "Admin" ||
    !!data.permissions?.[user.role]?.[module]?.[action]);
