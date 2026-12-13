// Server and tests share the validated ERP business rules. Persistence and
// identity are supplied by the API transaction, never by request body fields.
import {
  canAccess,
  roles,
  modules,
  actions,
} from "../src/erp/context/permissions.js";
import {
  today,
  totals,
  round,
  paidAmount,
  workdays,
  dateRange,
  addMonths,
} from "../src/erp/utils/format.js";
export function createErpEngine(initialState, identity) {
  const state = structuredClone(initialState);
  const load = () => state;
  const actor = (data) =>
    data.users.find((u) => u.id === identity.id && u.active !== false);
  function requireAccess(data, module, action = "view") {
    const user = actor(data);
    if (!canAccess(data, user, module, action)) {
      const error = Error("Your role cannot " + action + " " + module + ".");
      error.status = 403;
      throw error;
    }
    return user;
  }
  function commit() {}
  function audit(data, user, action, module, detail) {
    data.audit.unshift({
      id: crypto.randomUUID(),
      user: user.name,
      userId: user.id,
      action,
      module,
      detail,
      timestamp: new Date().toISOString(),
    });
  }
  function transaction(module, action, detail, fn) {
    const user = requireAccess(state, module, action);
    const result = fn(state, user);
    audit(state, user, action, module, detail);
    return result;
  }
  const moduleFor = (collection) =>
    ({ company: "settings", payments: "invoices", permissions: "users" })[
      collection
    ] || collection;
  function getData() {
    const data = load();
    const user = actor(data);
    if (!user) throw Error("This ERP user is inactive.");
    const output = { company: data.company, permissions: data.permissions };
    for (const key of Object.keys(data)) {
      if (
        Array.isArray(data[key]) &&
        canAccess(data, user, moduleFor(key), "view")
      )
        output[key] = data[key];
    }
    // Relation labels only: no salary/contact data leaks into employee or sales pickers.
    output.employeeOptions = data.employees.map(({ id, name, employeeId }) => ({
      id,
      name,
      employeeId,
    }));
    output.clientOptions = canAccess(data, user, "clients")
      ? data.clients.map(({ id, name }) => ({ id, name }))
      : [];
    if (user.role === "Employee") {
      for (const key of ["attendance", "timesheets", "leave"])
        output[key] = (output[key] || []).filter(
          (x) => x.employeeId === user.employeeId,
        );
      output.tasks = (output.tasks || []).filter(
        (x) => x.assignee === user.employeeId,
      );
    }
    return output;
  }
  const relations = {
    monthly: { clientId: "clients", assignee: "employees" },
    shoots: { clientId: "clients", assignee: "employees" },
    attendance: { employeeId: "employees" },
    timesheets: { employeeId: "employees", taskId: "tasks" },
    leave: { employeeId: "employees" },
    salary: { employeeId: "employees" },
    advances: { employeeId: "employees" },
    tasks: { assignee: "employees" },
    leads: { assignedTo: "employees" },
    quotations: { clientId: "clients", invoiceId: "invoices" },
    invoices: {
      clientId: "clients",
      quotationId: "quotations",
      recurringId: "recurring",
    },
    recurring: { clientId: "clients" },
    payments: { invoiceId: "invoices" },
    users: { employeeId: "employees" },
  };
  function validate(data, collection, record, user) {
    if (["monthly", "shoots"].includes(collection)) {
      if (
        typeof record.title !== "string" ||
        !record.title.trim() ||
        record.title.length > 200
      )
        throw Error("Enter a title of up to 200 characters.");
      if (!record.date) throw Error("Choose a schedule date.");
      const time = /^([01]\d|2[0-3]):[0-5]\d$/;
      if (
        !time.test(record.startTime) ||
        !time.test(record.endTime) ||
        record.endTime <= record.startTime
      )
        throw Error("End time must be after start time on the same day.");
      if (
        !["Planned", "Confirmed", "Completed", "Cancelled"].includes(
          record.status,
        )
      )
        throw Error("Select a valid schedule status.");
    }
    if (
      collection === "clients" &&
      record.contactPersons?.some(
        (p) =>
          !p.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email || ""),
      )
    )
      throw Error("Each contact person needs a name and valid email.");
    const requiredDates = {
      attendance: ["date"],
      timesheets: ["date"],
      leave: ["startDate", "endDate"],
      salary: ["effectiveDate"],
      advances: ["date", "startMonth"],
      invoices: ["date", "dueDate"],
      quotations: ["date", "dueDate"],
      expenses: ["date"],
      recurring: ["nextDate"],
    };
    for (const key of requiredDates[collection] || [])
      if (!record[key]) throw Error("Enter " + key + ".");
    const requiredRelations = {
      attendance: ["employeeId"],
      timesheets: ["employeeId", "taskId"],
      leave: ["employeeId"],
      salary: ["employeeId"],
      advances: ["employeeId"],
      tasks: ["assignee"],
      leads: ["assignedTo"],
      invoices: ["clientId"],
      quotations: ["clientId"],
      recurring: ["clientId"],
    };
    for (const key of requiredRelations[collection] || [])
      if (!record[key]) throw Error("Select a valid " + key + ".");
    const statuses = {
      attendance: ["Present", "Absent", "Half-day", "WFH"],
      timesheets: ["Submitted", "Approved", "Rejected"],
      leave: ["Pending", "Approved", "Rejected"],
      tasks: ["To do", "In progress", "Review", "Done"],
      invoices: ["Draft", "Issued"],
      quotations: ["Draft", "Sent", "Accepted", "Rejected"],
      recurring: ["Active", "Paused"],
      expenses: ["Pending", "Approved", "Rejected"],
    };
    if (statuses[collection] && !statuses[collection].includes(record.status))
      throw Error("Select a valid status.");
    for (const key of [
      "date",
      "joiningDate",
      "startDate",
      "endDate",
      "effectiveDate",
      "dueDate",
      "nextDate",
    ]) {
      if (
        record[key] &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(record[key]) ||
          !Number.isFinite(Date.parse(record[key] + "T12:00:00Z")) ||
          new Date(record[key] + "T12:00:00Z").toISOString().slice(0, 10) !==
            record[key])
      )
        throw Error("Enter a valid " + key + ".");
    }
    if (
      ["employees", "users"].includes(collection) &&
      (!record.name?.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email || ""))
    )
      throw Error("A name and valid email are required.");
    for (const [key, target] of Object.entries(relations[collection] || {})) {
      if (record[key] && !data[target].some((r) => r.id === record[key]))
        throw Error("Select a valid " + key + ".");
    }
    if (user.role === "Employee") {
      if (
        ["attendance", "timesheets", "leave"].includes(collection) &&
        record.employeeId !== user.employeeId
      )
        throw Error("You can only manage your own records.");
      if (collection === "tasks" && record.assignee !== user.employeeId)
        throw Error("You can only manage assigned tasks.");
      if (
        ["timesheets", "leave"].includes(collection) &&
        !["Submitted", "Pending"].includes(record.status)
      )
        throw Error("Only managers can approve requests.");
    }
    if (
      collection === "employees" &&
      data.employees.some(
        (x) =>
          x.id !== record.id &&
          (x.employeeId === record.employeeId ||
            x.email.toLowerCase() === record.email.toLowerCase()),
      )
    )
      throw Error("Employee ID and email must be unique.");
    if (collection === "users") {
      if (
        !["Admin", "HR", "Accounts", "Sales", "Employee"].includes(record.role)
      )
        throw Error("Select a valid role.");
      if (record.role === "Employee" && !record.employeeId)
        throw Error("Link employee users to an employee.");
      if (
        data.users.some(
          (x) =>
            x.id !== record.id &&
            x.email.toLowerCase() === record.email.toLowerCase(),
        )
      )
        throw Error("Email already belongs to an ERP user.");
      if (
        record.id === user.id &&
        (record.active === false || record.role !== "Admin")
      )
        throw Error("Keep your own administrator account active.");
    }
    if (collection === "attendance") {
      if (record.date > today())
        throw Error("Attendance cannot be recorded in the future.");
      if (
        record.checkOut &&
        (!record.checkIn || record.checkOut <= record.checkIn)
      )
        throw Error("Check-out must follow check-in.");
      if (
        data.attendance.some(
          (x) =>
            x.id !== record.id &&
            x.employeeId === record.employeeId &&
            x.date === record.date,
        )
      )
        throw Error("Attendance already exists for that employee and date.");
    }
    if (collection === "timesheets") {
      if (
        !Number.isFinite(Number(record.hours)) ||
        record.hours <= 0 ||
        record.hours > 24
      )
        throw Error("Hours must be between 0 and 24.");
      if (
        data.timesheets
          .filter(
            (x) =>
              x.id !== record.id &&
              x.employeeId === record.employeeId &&
              x.date === record.date,
          )
          .reduce((s, x) => s + Number(x.hours), 0) +
          Number(record.hours) >
        24
      )
        throw Error("Daily hours cannot exceed 24.");
    }
    if (collection === "leave" && record.status !== "Rejected") {
      if (record.endDate < record.startDate)
        throw Error("End date must follow start date.");
      if (
        data.leave.some(
          (x) =>
            x.id !== record.id &&
            x.employeeId === record.employeeId &&
            x.status !== "Rejected" &&
            x.startDate <= record.endDate &&
            x.endDate >= record.startDate,
        )
      )
        throw Error("This leave overlaps another request.");
      const requested = dateRange(record.startDate, record.endDate);
      if (requested.length >= 370)
        throw Error("Leave requests must be shorter than a year.");
      for (const year of new Set(requested.map((date) => date.slice(0, 4)))) {
        const used = data.leave
          .filter(
            (x) =>
              x.id !== record.id &&
              x.employeeId === record.employeeId &&
              x.type === record.type &&
              x.status !== "Rejected",
          )
          .reduce(
            (sum, x) =>
              sum +
              dateRange(x.startDate, x.endDate).filter((date) =>
                date.startsWith(year),
              ).length,
            0,
          );
        if (
          used + requested.filter((date) => date.startsWith(year)).length >
          ({ Casual: 12, Sick: 6, Paid: 18 }[record.type] || 0)
        )
          throw Error("Insufficient annual leave balance.");
      }
    }
    if (
      collection === "salary" &&
      data.salary.some(
        (x) => x.id !== record.id && x.employeeId === record.employeeId,
      )
    )
      throw Error("Edit the existing salary structure for this employee.");
    if (["salary", "advances", "expenses", "recurring"].includes(collection)) {
      for (const field of [
        "basic",
        "hra",
        "allowances",
        "deductions",
        "amount",
        "monthlyDeduction",
        "gst",
      ])
        if (
          record[field] != null &&
          (!Number.isFinite(Number(record[field])) || Number(record[field]) < 0)
        )
          throw Error(field + " must be a non-negative number.");
    }
    if (
      collection === "advances" &&
      (Number(record.monthlyDeduction) <= 0 ||
        Number(record.amount) < Number(record.repaid || 0))
    )
      throw Error("Use a positive installment and an amount above repayments.");
    if (["quotations", "invoices"].includes(collection)) {
      if (
        !record.items?.length ||
        record.items.some(
          (x) =>
            !x.description?.trim() ||
            !Number.isFinite(Number(x.qty)) ||
            Number(x.qty) <= 0 ||
            !Number.isFinite(Number(x.rate)) ||
            Number(x.rate) < 0 ||
            !Number.isFinite(Number(x.gst)) ||
            Number(x.gst) < 0 ||
            Number(x.gst) > 28,
        )
      )
        throw Error(
          "Add valid line items with positive quantity and GST between 0–28%.",
        );
      if (
        !Number.isFinite(Number(record.discount)) ||
        record.discount < 0 ||
        record.discount > 100
      )
        throw Error("Discount must be between 0 and 100%.");
      if (record.dueDate < record.date)
        throw Error("Due date must follow document date.");
    }
  }
  function saveRecord(collection, record) {
    return transaction(
      moduleFor(collection),
      record.id ? "edit" : "create",
      "Saved " + (record.name || record.title || record.number || collection),
      (data, user) => {
        if (
          ["audit", "payroll", "payments", "permissions", "company"].includes(
            collection,
          )
        )
          throw Error("Use the dedicated workflow for this record.");
        if (!Array.isArray(data[collection])) throw Error("Unknown module.");
        const old = data[collection].find((x) => x.id === record.id);
        if (record.id && !old) throw Error("This record no longer exists.");
        if (
          old &&
          user.role === "Employee" &&
          ((["attendance", "timesheets", "leave"].includes(collection) &&
            old.employeeId !== user.employeeId) ||
            (collection === "tasks" && old.assignee !== user.employeeId))
        )
          throw Error("You can only manage your own records.");
        if (collection === "quotations" && old?.invoiceId)
          throw Error("Converted quotations are locked.");
        if (
          collection === "invoices" &&
          old &&
          data.payments.some((p) => p.invoiceId === old.id)
        )
          throw Error(
            "Paid invoices are locked. Record payments using the payment action.",
          );
        if (
          user.role === "Employee" &&
          old &&
          ["timesheets", "leave"].includes(collection) &&
          ["Approved", "Rejected"].includes(old.status)
        )
          throw Error("Reviewed records are locked.");
        const next = {
          ...old,
          ...record,
          id: record.id || crypto.randomUUID(),
        };
        if (collection === "salary") {
          next.history = [...(old?.history || [])];
          if (old)
            next.history.unshift({
              date: today(),
              basic: old.basic,
              hra: old.hra,
              allowances: old.allowances,
              deductions: old.deductions,
              effectiveDate: old.effectiveDate,
            });
        }
        if (collection === "advances") {
          next.repaid = old?.repaid || 0;
          next.repayments = old?.repayments || [];
        }
        if (collection === "tasks") {
          next.comments = old?.comments || [];
        }
        if (collection === "leads") {
          next.followUps = old?.followUps || [];
          if (old?.clientId) {
            next.clientId = old.clientId;
            next.status = "Won";
          }
        }
        if (collection === "invoices" && !old) next.number = nextInvoice(data);
        if (collection === "quotations" && !old) {
          data.company.nextQuotation ||= 1002;
          do {
            next.number = "Q-" + data.company.nextQuotation++;
          } while (data.quotations.some((q) => q.number === next.number));
        }
        if (old && ["invoices", "quotations"].includes(collection))
          next.number = old.number;
        validate(data, collection, next, user);
        if (old)
          data[collection] = data[collection].map((x) =>
            x.id === next.id ? next : x,
          );
        else data[collection].push(next);
        return next;
      },
    );
  }
  function deleteRecord(collection, id) {
    return transaction(
      moduleFor(collection),
      "delete",
      "Deleted " + collection + " " + id,
      (data, user) => {
        if (["audit", "payroll", "payments"].includes(collection))
          throw Error("Financial and audit records cannot be deleted.");
        const row = data[collection]?.find((x) => x.id === id);
        if (!row) throw Error("Record not found.");
        if (
          ["invoices", "quotations"].includes(collection) &&
          row.status !== "Draft"
        )
          throw Error("Only draft financial documents can be deleted.");
        if (
          collection === "advances" &&
          data.payroll.some((p) =>
            p.advanceDeductions?.some((a) => a.id === id),
          )
        )
          throw Error(
            "This advance is linked to payroll and must be retained.",
          );
        if (collection === "users" && id === user.id)
          throw Error("You cannot delete your own account.");
        for (const [source, fields] of Object.entries(relations))
          for (const [field, target] of Object.entries(fields))
            if (
              target === collection &&
              (data[source] || []).some((x) => x[field] === id)
            )
              throw Error(
                "This record is linked to " + source + ". Archive it instead.",
              );
        if (
          collection === "employees" &&
          data.payroll.some((x) => x.employeeId === id)
        )
          throw Error("Employee has payroll history.");
        if (collection === "leads" && row.clientId)
          throw Error("Converted leads must be retained.");
        data[collection] = data[collection].filter((x) => x.id !== id);
      },
    );
  }
  function saveCompany(company) {
    return transaction(
      "settings",
      "edit",
      "Updated company settings",
      (data) => {
        if (
          !company.name ||
          !company.invoicePrefix ||
          !Number.isInteger(Number(company.nextInvoice)) ||
          Number(company.nextInvoice) < data.company.nextInvoice
        )
          throw Error(
            "Company name, prefix and a non-decreasing invoice counter are required.",
          );
        data.company = {
          ...data.company,
          ...company,
          currency: "INR",
          nextInvoice: Number(company.nextInvoice),
        };
      },
    );
  }
  function savePermissions(permissions) {
    return transaction("users", "edit", "Updated role permissions", (data) => {
      data.permissions = Object.fromEntries(
        roles.map((role) => [
          role,
          Object.fromEntries(
            modules.map((module) => [
              module,
              Object.fromEntries(
                actions.map((action) => [
                  action,
                  role === "Admin" ||
                    Boolean(
                      permissions[role]?.[module]?.view &&
                        permissions[role]?.[module]?.[action],
                    ),
                ]),
              ),
            ]),
          ),
        ]),
      );
    });
  }
  // Workflow mutations commit related records together so interrupted saves cannot
  // leave an invoice/payment or payroll/advance relationship half-written.
  function reviewRequest(collection, id, status) {
    return transaction(
      collection,
      "edit",
      status + " request",
      (data, user) => {
        if (user.role === "Employee")
          throw Error("Only managers may review requests.");
        if (
          !["leave", "timesheets", "expenses"].includes(collection) ||
          !["Approved", "Rejected"].includes(status)
        )
          throw Error("Invalid approval action.");
        const row = data[collection].find((x) => x.id === id);
        if (!row) throw Error("Request not found.");
        validate(data, collection, { ...row, status }, user);
        row.status = status;
        row.reviewedBy = user.name;
        row.reviewedAt = new Date().toISOString();
      },
    );
  }
  function checkAttendance(employeeId, action) {
    return transaction(
      "attendance",
      action === "in" ? "create" : "edit",
      "Checked " + action,
      (data, user) => {
        if (user.role === "Employee" && employeeId !== user.employeeId)
          throw Error("You can only check yourself in.");
        if (
          !data.employees.some(
            (e) => e.id === employeeId && e.status === "Active",
          )
        )
          throw Error("Choose an active employee.");
        const date = today(),
          time = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date());
        const row = data.attendance.find(
          (x) => x.employeeId === employeeId && x.date === date,
        );
        if (action === "in") {
          if (row)
            throw Error(
              "Attendance already recorded today. Edit the existing record if needed.",
            );
          data.attendance.push({
            id: crypto.randomUUID(),
            employeeId,
            date,
            status: "Present",
            checkIn: time,
            checkOut: "",
          });
        } else {
          if (!row?.checkIn) throw Error("Check in first.");
          if (row.checkOut) throw Error("Already checked out today.");
          if (time <= row.checkIn)
            throw Error("Check out after your check-in time.");
          row.checkOut = time;
        }
      },
    );
  }
  function runPayroll(month) {
    return transaction(
      "payroll",
      "create",
      "Payroll run for " + month,
      (data, user) => {
        if (
          !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
          month > today().slice(0, 7)
        )
          throw Error("Choose the current month or a previous month.");
        let count = 0;
        for (const employee of data.employees.filter(
          (e) => e.status === "Active" && e.joiningDate <= month + "-31",
        )) {
          if (
            data.payroll.some(
              (p) => p.employeeId === employee.id && p.month === month,
            )
          )
            continue;
          const end = workdays(month).at(-1),
            structure = data.salary.find((s) => s.employeeId === employee.id);
          if (!structure)
            throw Error("Add a salary structure for " + employee.name + ".");
          const versions = [structure, ...(structure.history || [])]
            .filter((s) => s.effectiveDate <= end)
            .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));
          const salary = versions[0];
          if (!salary)
            throw Error(
              "No salary structure effective in this month for " +
                employee.name +
                ".",
            );
          const days = workdays(month),
            eligible = days.filter((d) => d >= employee.joiningDate);
          let paidDays = 0;
          for (const date of eligible) {
            const attendance = data.attendance.find(
              (a) => a.employeeId === employee.id && a.date === date,
            );
            const leave = data.leave.some(
              (l) =>
                l.employeeId === employee.id &&
                l.status === "Approved" &&
                l.startDate <= date &&
                l.endDate >= date,
            );
            paidDays += leave
              ? 1
              : attendance
                ? { Present: 1, WFH: 1, "Half-day": 0.5 }[attendance.status] ||
                  0
                : 0;
          }
          const gross = round(
            Number(salary.basic) +
              Number(salary.hra) +
              Number(salary.allowances),
          );
          const earned = round((gross * paidDays) / days.length),
            deductions = Math.min(earned, Number(salary.deductions));
          let available = round(earned - deductions);
          const advanceDeductions = [];
          for (const advance of data.advances.filter(
            (a) =>
              a.employeeId === employee.id &&
              a.status === "Active" &&
              a.startMonth <= month,
          )) {
            const reserved = data.payroll
              .filter((p) => p.status === "Pending")
              .flatMap((p) => p.advanceDeductions || [])
              .filter((a) => a.id === advance.id)
              .reduce((s, a) => s + a.amount, 0);
            const amount = round(
              Math.max(
                0,
                Math.min(
                  available,
                  Number(advance.monthlyDeduction),
                  advance.amount - (advance.repaid || 0) - reserved,
                ),
              ),
            );
            if (amount > 0) {
              advanceDeductions.push({ id: advance.id, amount });
              available = round(available - amount);
            }
          }
          data.payroll.push({
            id: crypto.randomUUID(),
            employeeId: employee.id,
            employeeName: employee.name,
            month,
            date: today(),
            gross,
            workingDays: days.length,
            paidDays,
            lossOfPay: round(gross - earned),
            deductions,
            advanceDeductions,
            advanceTotal: round(
              advanceDeductions.reduce((s, a) => s + a.amount, 0),
            ),
            net: available,
            status: "Pending",
          });
          audit(
            data,
            user,
            "create",
            "payroll",
            "Generated " + month + " payroll for " + employee.name,
          );
          count++;
        }
        if (!count)
          throw Error(
            "Payroll already exists for all active employees in this month.",
          );
        return count;
      },
    );
  }
  function markPayrollPaid(id) {
    return transaction(
      "payroll",
      "edit",
      "Marked payroll paid",
      (data, user) => {
        const row = data.payroll.find((x) => x.id === id);
        if (!row || row.status === "Paid")
          throw Error("Payroll is missing or already paid.");
        for (const deduction of row.advanceDeductions) {
          const advance = data.advances.find((a) => a.id === deduction.id);
          if (!advance) throw Error("A linked advance is missing.");
          if (round((advance.repaid || 0) + deduction.amount) > advance.amount)
            throw Error("Advance balance changed. Review payroll.");
          advance.repaid = round((advance.repaid || 0) + deduction.amount);
          advance.repayments = [
            ...(advance.repayments || []),
            {
              amount: deduction.amount,
              month: row.month,
              date: today(),
              payrollId: row.id,
            },
          ];
          if (advance.repaid >= advance.amount) advance.status = "Repaid";
          audit(
            data,
            user,
            "edit",
            "advances",
            "Payroll repayment " + deduction.amount + " against " + advance.id,
          );
        }
        row.status = "Paid";
        row.paidDate = today();
      },
    );
  }
  function addTaskComment(id, text) {
    return transaction("tasks", "edit", "Added task comment", (data, user) => {
      const task = data.tasks.find((t) => t.id === id);
      if (!task) throw Error("Task not found.");
      if (user.role === "Employee" && task.assignee !== user.employeeId)
        throw Error("You can only comment on your assigned tasks.");
      if (!text.trim()) throw Error("Write a comment first.");
      task.comments.push({
        id: crypto.randomUUID(),
        text: text.trim(),
        user: user.name,
        date: new Date().toISOString(),
      });
    });
  }
  function addFollowUp(id, { date, notes }) {
    return transaction(
      "leads",
      "edit",
      "Scheduled lead follow-up",
      (data, user) => {
        const lead = data.leads.find((l) => l.id === id);
        if (!lead) throw Error("Lead not found.");
        if (!date || !notes.trim())
          throw Error("A date and notes are required.");
        lead.followUps.push({
          id: crypto.randomUUID(),
          date,
          notes: notes.trim(),
          user: user.name,
        });
        lead.followUpDate = date;
        lead.notes = notes.trim();
      },
    );
  }
  function convertLead(id) {
    return transaction(
      "leads",
      "edit",
      "Converted lead to client",
      (data, user) => {
        requireAccess(data, "clients", "create");
        const lead = data.leads.find((l) => l.id === id);
        if (!lead) throw Error("Lead not found.");
        if (lead.clientId) throw Error("This lead has already been converted.");
        const client = {
          id: crypto.randomUUID(),
          name: lead.name,
          contact: lead.contact,
          email: lead.email,
          phone: lead.phone,
          gstin: "",
          address: "",
          status: "Active",
          requirements: lead.notes,
          agreement: "",
          advanceReceived: false,
          kickoffDate: "",
          onboardingStep: 0,
          leadId: lead.id,
        };
        data.clients.push(client);
        lead.status = "Won";
        lead.clientId = client.id;
        audit(
          data,
          user,
          "create",
          "clients",
          "Created " + client.name + " from lead",
        );
        return client;
      },
    );
  }
  function nextInvoice(data) {
    let number;
    do {
      number = data.company.invoicePrefix + "-" + data.company.nextInvoice++;
    } while (data.invoices.some((i) => i.number === number));
    return number;
  }
  function convertQuotation(id) {
    return transaction(
      "quotations",
      "edit",
      "Converted quotation to invoice",
      (data, user) => {
        requireAccess(data, "invoices", "create");
        const quote = data.quotations.find((q) => q.id === id);
        if (!quote) throw Error("Quotation not found.");
        if (quote.invoiceId) throw Error("Quotation already converted.");
        if (quote.status !== "Accepted")
          throw Error("Accept the quotation before converting it.");
        const invoice = {
          ...quote,
          id: crypto.randomUUID(),
          number: nextInvoice(data),
          date: today(),
          dueDate: addMonths(today(), 1),
          status: "Issued",
          quotationId: id,
        };
        delete invoice.invoiceId;
        data.invoices.push(invoice);
        quote.invoiceId = invoice.id;
        audit(
          data,
          user,
          "create",
          "invoices",
          "Created " + invoice.number + " from " + quote.number,
        );
        return invoice;
      },
    );
  }
  function recordPayment(invoiceId, values) {
    return transaction(
      "invoices",
      "edit",
      "Recorded invoice payment",
      (data, user) => {
        const invoice = data.invoices.find((i) => i.id === invoiceId);
        if (!invoice || invoice.status === "Draft")
          throw Error("Issue the invoice before recording a payment.");
        const amount = round(Number(values.amount)),
          balance = round(
            totals(invoice).total - paidAmount(invoice, data.payments),
          );
        if (!Number.isFinite(amount) || amount <= 0 || amount > balance)
          throw Error(
            "Payment must be positive and no greater than the outstanding balance.",
          );
        if (!values.date || values.date > today() || values.date < invoice.date)
          throw Error("Payment date must be between invoice date and today.");
        const payment = {
          id: crypto.randomUUID(),
          invoiceId,
          date: values.date,
          method: values.method || "Bank transfer",
          reference: values.reference || "",
          amount,
        };
        data.payments.push(payment);
        audit(
          data,
          user,
          "create",
          "payments",
          "Received " + amount + " for " + invoice.number,
        );
        return payment;
      },
    );
  }
  function mockEmailInvoice(id) {
    return transaction("invoices", "edit", "Mock email queued", (data) => {
      const invoice = data.invoices.find((i) => i.id === id);
      if (!invoice) throw Error("Invoice not found.");
      const client = data.clients.find((c) => c.id === invoice.clientId);
      if (!client?.email) throw Error("Add a client email first.");
      invoice.emailLog = [
        ...(invoice.emailLog || []),
        {
          date: new Date().toISOString(),
          to: client.email,
          status: "Simulated",
        },
      ];
      return client.email;
    });
  }
  function runRecurring(asOf = today()) {
    return transaction(
      "recurring",
      "edit",
      "Ran recurring billing scheduler",
      (data, user) => {
        requireAccess(data, "invoices", "create");
        let count = 0;
        for (const schedule of data.recurring.filter(
          (r) => r.status === "Active",
        )) {
          let runs = 0;
          while (schedule.nextDate <= asOf && runs < 36) {
            const date = schedule.nextDate;
            if (
              !data.invoices.some(
                (i) =>
                  i.recurringId === schedule.id && i.recurringDate === date,
              )
            ) {
              const invoice = {
                id: crypto.randomUUID(),
                number: nextInvoice(data),
                clientId: schedule.clientId,
                date,
                dueDate: addMonths(date, 1),
                items: [
                  {
                    description: schedule.description,
                    qty: 1,
                    rate: schedule.amount,
                    gst: schedule.gst,
                  },
                ],
                discount: 0,
                taxType: schedule.taxType,
                terms: schedule.terms,
                status: "Issued",
                recurringId: schedule.id,
                recurringDate: date,
              };
              data.invoices.push(invoice);
              audit(
                data,
                user,
                "create",
                "invoices",
                "Generated recurring " + invoice.number,
              );
              count++;
            }
            schedule.nextDate = addMonths(
              date,
              { Monthly: 1, Quarterly: 3, Yearly: 12 }[schedule.frequency] || 1,
            );
            runs++;
          }
          if (runs)
            audit(
              data,
              user,
              "edit",
              "recurring",
              "Advanced schedule " + schedule.id + " to " + schedule.nextDate,
            );
        }
        return count;
      },
    );
  }
  function onboardClient(id, step, values) {
    return transaction(
      "onboarding",
      "edit",
      "Completed client onboarding step " + (step + 1),
      (data, user) => {
        requireAccess(data, "clients", "edit");
        const client = data.clients.find((c) => c.id === id);
        if (!client) throw Error("Client not found.");
        if ((client.onboardingStep || 0) !== step)
          throw Error(
            "This onboarding step has already changed. Reopen the client.",
          );
        if (step === 0) {
          if (!values.name || !values.email || !values.address)
            throw Error("Company, email and billing address are required.");
          Object.assign(client, {
            name: values.name,
            contact: values.contact,
            email: values.email,
            phone: values.phone,
            address: values.address,
            gstin: values.gstin || "",
          });
        } else if (step === 1) {
          if (!values.requirements?.trim())
            throw Error("Document the requirements.");
          client.requirements = values.requirements;
        } else if (step === 2) {
          if (!values.agreement?.trim())
            throw Error("Enter an agreement reference.");
          client.agreement = values.agreement;
        } else if (step === 3) {
          requireAccess(data, "invoices", "create");
          requireAccess(data, "invoices", "edit");
          const amount = round(Number(values.amount));
          if (!Number.isFinite(amount) || amount <= 0)
            throw Error("Enter a positive advance amount.");
          const invoice = {
            id: crypto.randomUUID(),
            number: nextInvoice(data),
            clientId: id,
            date: today(),
            dueDate: today(),
            items: [
              {
                description: "Onboarding advance",
                qty: 1,
                rate: amount,
                gst: 0,
              },
            ],
            discount: 0,
            taxType: "Intrastate",
            terms:
              "Advance payment received; confirm tax treatment before commercial use.",
            status: "Issued",
          };
          data.invoices.push(invoice);
          data.payments.push({
            id: crypto.randomUUID(),
            invoiceId: invoice.id,
            date: today(),
            amount,
            method: values.method,
            reference: values.reference,
          });
          client.advanceReceived = true;
          client.advanceInvoiceId = invoice.id;
          audit(
            data,
            user,
            "create",
            "invoices",
            "Created onboarding advance " + invoice.number,
          );
          audit(
            data,
            user,
            "create",
            "payments",
            "Received onboarding advance " + amount,
          );
        } else if (step === 4) {
          if (!values.kickoffDate) throw Error("Choose a kickoff date.");
          client.kickoffDate = values.kickoffDate;
        } else throw Error("Onboarding is complete.");
        client.onboardingStep = step + 1;
        audit(
          data,
          user,
          "edit",
          "clients",
          "Updated onboarding for " + client.name,
        );
      },
    );
  }

  return {
    getData,
    snapshot: () => state,
    saveRecord,
    deleteRecord,
    saveCompany,
    savePermissions,
    reviewRequest,
    checkAttendance,
    runPayroll,
    markPayrollPaid,
    addTaskComment,
    addFollowUp,
    convertLead,
    convertQuotation,
    recordPayment,
    mockEmailInvoice,
    runRecurring,
    onboardClient,
  };
}
