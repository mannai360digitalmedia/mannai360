# Mannai360 ERP

The ERP at `/admin/erp` now uses the Express/MySQL backend and individual server-authenticated accounts. Follow [project setup](../../README.md) and [Hostinger deployment](../../HOSTINGER.md). No default password or browser role simulation is active.

## Structure

```text
src/erp/
  components/
    ErpLayout.jsx, ErpSidebar.jsx, ErpTopbar.jsx
    StatCard.jsx, DataTable.jsx, FormDrawer.jsx, ConfirmDialog.jsx
    StatusBadge.jsx, EmptyState.jsx, PrintableDocument.jsx, PageHeading.jsx
    RecordForm.jsx, ResourcePage.jsx, PeopleWorkspace.jsx, ContactPersons.jsx
    DocumentForm.jsx, DocumentsPage.jsx
  pages/
    overview/ Dashboard.jsx, ReportsPnL.jsx
    people/ Employees.jsx, Attendance.jsx, Timesheets.jsx, Leave.jsx
            Payroll.jsx, Salary.jsx, Advances.jsx
    work/ ProductsApps.jsx, Tasks.jsx
    crm/ LeadsFollowUps.jsx
    sales/ OnboardClients.jsx, Clients.jsx, Quotations.jsx, Invoices.jsx
           RecurringBilling.jsx, Expenses.jsx, GstReport.jsx
    system/ CompanySettings.jsx, TeamRoles.jsx, AuditLog.jsx
  context/ ErpAuthContext.jsx, permissions.js
  services/ erpApi.js, erpApi.test.js
  data/ seed.js, schemas.js, navigation.js
  hooks/ useCollection.js, useDialogFocus.js
  utils/ format.js
  routes/ ErpRoutes.jsx
  erp.css
  README.md
```

The module uses the shared API authentication adapter and server-side workflow engine.

## Roles

Admin creates individual accounts under Team & roles. Each person signs in using their own email and password. The server validates role permissions and record ownership on every operation. Use the name button in the top bar to change your password.

Menus and direct routes use the permission matrix. Service writes independently check create/edit/delete permissions. Employee personas see only their own attendance, timesheets, leave, and assigned tasks; they cannot approve their own requests. Audit and financial postings use dedicated workflows rather than unrestricted CRUD.

| Role     | Default scope                                                               |
| -------- | --------------------------------------------------------------------------- |
| Admin    | All modules and permission management                                       |
| HR       | People, payroll, products, tasks, dashboard                                 |
| Accounts | Payroll, salary, advances, clients, sales documents, expenses, reports, GST |
| Sales    | Leads, onboarding, clients, quotations, invoices, products, tasks           |
| Employee | Own attendance, timesheets, leave, assigned tasks; product viewing          |

The permission matrix can narrow or expand module actions. Admin access is retained. Employee ownership and approval restrictions remain enforced even when module access is enabled.

## Workflow guide

### People

- **Employees:** add profiles, upload photos, edit, search, filter, sort, export, and view profile details. Employee IDs/emails are unique. Referenced employees cannot be deleted; use Inactive instead.
- **Attendance:** select an employee and month to inspect a calendar and summary. Check in/out uses the India timezone. Duplicate employee/date records and reversed check-out times are rejected. Managers can edit daily records.
- **Timesheets:** choose a week starting date, log task/project hours, and approve or reject submissions. Daily hours cannot exceed 24.
- **Leave:** apply for casual, sick, or paid leave; managers approve or reject. Demo annual allowances are 12 casual, 6 sick, and 18 paid calendar days. Overlapping requests and insufficient balances are rejected. A calendar shows approved and pending leave.
- **Salary:** define basic, HRA, allowances, deductions, and effective date. Editing preserves the previous structure in revision history.
- **Advances:** set an amount, repayment start month, and monthly deduction. The detail view shows remaining balance and installment count.
- **Payroll:** select a month and run payroll once per active employee. Print payslips and mark payments paid. Advance balances update only when payroll is marked paid; repeated marking is rejected.

Payroll is a simplified demonstration policy, not a statutory payroll engine: Monday–Friday are working days; approved leave counts as paid; WFH counts as a full day; half-day counts as 0.5; absent or unrecorded workdays reduce earned salary. No holiday calendar, PF, ESI, TDS, gratuity, or statutory calculations are included. The structure effective by month-end is used for the month. Current-month payroll includes the entire month and is best generated after attendance is complete. Generated payroll is a snapshot, cannot be duplicated or deleted, and does not silently change after attendance edits.

### Work & CRM

- **Tasks:** drag cards between columns, or use each card’s status selector for keyboard and touch access. Assignee and priority filters apply to board and table. Comments retain their author and timestamp.
- **Products:** manage descriptions, versions, teams, lifecycle status, and links.
- **Leads:** filter pipeline stages, schedule follow-ups, inspect history, and see overdue reminders.
- **Convert lead:** creates one linked client and marks the lead Won. Repeated conversion is rejected.

### Sales & accounts

- **Onboarding:** complete details → requirements → agreement reference → advance payment → kickoff. The advance step creates a linked zero-tax advance invoice and payment in the demo ledger. Verify actual tax treatment before commercial use.
- **Quotations:** add any number of line items, quantities, rates, GST percentages, discount, terms, and tax treatment. Accept the quotation before converting it to an invoice. Conversion retains both IDs and is allowed only once.
- **Invoices:** numbers use the company prefix/counter. Issue a draft before receiving payment. Payment dates/amounts are checked; overpayments are rejected. Status derives from balance and due date. Invoices with payments are locked against amount edits.
- **Email:** the mail action records a simulated email event; no email is actually sent.
- **Recurring:** opening the page runs the server scheduler for due schedules. The manual action also catches up due cycles, capped at 36 per schedule per run. Pause/resume is available. A schedule/cycle can generate only one invoice. For unattended processing, configure the server cron described in HOSTINGER.md.
- **Expenses:** record pre-tax cost and eligible input GST separately, attach a receipt image, then approve or reject.
- **P&L:** date-filtered cash-management report using received payments, approved expenses, and paid payroll. GST-inclusive cash figures are not statutory accrual accounts.
- **GST:** monthly GSTR-1-style B2B/B2C grouping, taxable value, CGST/SGST/IGST, and approved-expense input credit. This is an illustrative working summary, not a filing engine.

All amounts are formatted in INR. Discount is applied before GST and each line’s tax is rounded to two decimals. Intrastate tax is split into CGST/SGST; interstate tax uses IGST. The UI requires an explicit tax treatment rather than inferring legal place-of-supply rules.

### Documents, exports, settings

The reusable print preview supports invoices, quotations, payslips, and P&L. Choose **Print / Save PDF**, then select your browser’s PDF destination. Print styles hide the app and use A4 margins.

Table CSV exports respect search and filters and escape spreadsheet formulas. Profile photos and receipt images accept JPEG, PNG and WebP up to 2 MB; files are re-encoded and access controlled by the server.

Company settings apply to ERP documents, independently of website settings. Invoice counters cannot be moved backward. Audit log entries capture actor, action, module, detail, and time for mutations and account logins. The UI is read-only; database administrators can still alter underlying records.

## Backend and verification

See [project documentation](../../README.md) for MySQL schema, API contracts, integration tests and future backend migration. Historical mock-service tests remain for regression coverage; runtime uses the real API. Payroll policies remain simplified as described above. Invoice email is simulated. Production deployment and persistent upload storage must be configured on the client account using [HOSTINGER.md](../../HOSTINGER.md).

## Schedule

**Schedule → Monthly** shows a month calendar containing monthly plans and permitted shoot entries, with a filtered list for managing monthly plans. **Schedule → Shoot** manages shoot records. Both support create, view, edit, delete, search and CSV export using the existing table tools. Fields include title, date, start/end time, optional client/assignee/location, status and notes. Times use IST; each entry must end after it starts on the same day. A monthly plan is a dated entry, not an automatically recurring booking.

Run `npm run db:migrate` when upgrading an existing installation; schema v2 adds empty `erp_monthly` and `erp_shoots` tables without resetting data. Admin has access by default. Grant other roles access through Team & roles. No sample schedules are inserted.
