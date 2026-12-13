// Each ERP collection has its own table. Explicit relational columns provide
// foreign keys, uniqueness, and decimal amounts; JSON retains flexible UI fields.
export const tables = {
  employees: {
    columns: {
      email: ["VARCHAR(254)", (r) => r.email?.toLowerCase()],
      employee_number: ["VARCHAR(64)", (r) => r.employeeId],
    },
    constraints: [
      "UNIQUE KEY employee_email (email)",
      "UNIQUE KEY employee_number (employee_number)",
    ],
  },
  clients: { columns: {} },
  products: { columns: {} },
  users: {
    columns: {
      email: ["VARCHAR(254)", (r) => r.email?.toLowerCase()],
      employee_id: ["VARCHAR(64)", (r) => r.employeeId || null],
    },
    constraints: [
      "UNIQUE KEY user_email (email)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  tasks: {
    columns: { employee_id: ["VARCHAR(64)", (r) => r.assignee] },
    constraints: ["FOREIGN KEY (employee_id) REFERENCES erp_employees(id)"],
  },
  attendance: {
    columns: {
      employee_id: ["VARCHAR(64)", (r) => r.employeeId],
      work_date: ["DATE", (r) => r.date],
    },
    constraints: [
      "UNIQUE KEY attendance_day (employee_id,work_date)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  timesheets: {
    columns: {
      employee_id: ["VARCHAR(64)", (r) => r.employeeId],
      task_id: ["VARCHAR(64)", (r) => r.taskId],
      work_date: ["DATE", (r) => r.date],
    },
    constraints: [
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
      "FOREIGN KEY (task_id) REFERENCES erp_tasks(id)",
    ],
  },
  leave: {
    columns: { employee_id: ["VARCHAR(64)", (r) => r.employeeId] },
    constraints: ["FOREIGN KEY (employee_id) REFERENCES erp_employees(id)"],
  },
  salary: {
    columns: { employee_id: ["VARCHAR(64)", (r) => r.employeeId] },
    constraints: [
      "UNIQUE KEY salary_employee (employee_id)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  advances: {
    columns: {
      employee_id: ["VARCHAR(64)", (r) => r.employeeId],
      amount: ["DECIMAL(14,2)", (r) => r.amount],
    },
    constraints: ["FOREIGN KEY (employee_id) REFERENCES erp_employees(id)"],
  },
  payroll: {
    columns: {
      employee_id: ["VARCHAR(64)", (r) => r.employeeId],
      pay_month: ["CHAR(7)", (r) => r.month],
      net_amount: ["DECIMAL(14,2)", (r) => r.net],
    },
    constraints: [
      "UNIQUE KEY payroll_month (employee_id,pay_month)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  leads: {
    columns: {
      employee_id: ["VARCHAR(64)", (r) => r.assignedTo],
      client_id: ["VARCHAR(64)", (r) => r.clientId || null],
    },
    constraints: [
      "UNIQUE KEY converted_client (client_id)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
      "FOREIGN KEY (client_id) REFERENCES erp_clients(id)",
    ],
  },
  quotations: {
    columns: {
      client_id: ["VARCHAR(64)", (r) => r.clientId],
      number: ["VARCHAR(100)", (r) => r.number],
    },
    constraints: [
      "UNIQUE KEY quotation_number (number)",
      "FOREIGN KEY (client_id) REFERENCES erp_clients(id)",
    ],
  },
  recurring: {
    columns: { client_id: ["VARCHAR(64)", (r) => r.clientId] },
    constraints: ["FOREIGN KEY (client_id) REFERENCES erp_clients(id)"],
  },
  invoices: {
    columns: {
      client_id: ["VARCHAR(64)", (r) => r.clientId],
      quotation_id: ["VARCHAR(64)", (r) => r.quotationId || null],
      recurring_id: ["VARCHAR(64)", (r) => r.recurringId || null],
      cycle_date: ["DATE", (r) => r.recurringDate || null],
      number: ["VARCHAR(100)", (r) => r.number],
    },
    constraints: [
      "UNIQUE KEY invoice_number (number)",
      "UNIQUE KEY quotation_invoice (quotation_id)",
      "UNIQUE KEY recurring_cycle (recurring_id,cycle_date)",
      "FOREIGN KEY (client_id) REFERENCES erp_clients(id)",
      "FOREIGN KEY (quotation_id) REFERENCES erp_quotations(id)",
      "FOREIGN KEY (recurring_id) REFERENCES erp_recurring(id)",
    ],
  },
  payments: {
    columns: {
      invoice_id: ["VARCHAR(64)", (r) => r.invoiceId],
      amount: ["DECIMAL(14,2)", (r) => r.amount],
      paid_date: ["DATE", (r) => r.date],
    },
    constraints: ["FOREIGN KEY (invoice_id) REFERENCES erp_invoices(id)"],
  },
  expenses: {
    columns: {
      amount: ["DECIMAL(14,2)", (r) => r.amount],
      expense_date: ["DATE", (r) => r.date],
    },
  },
  monthly: {
    columns: {
      schedule_date: ["DATE", (r) => r.date],
      client_id: ["VARCHAR(64)", (r) => r.clientId || null],
      employee_id: ["VARCHAR(64)", (r) => r.assignee || null],
    },
    constraints: [
      "INDEX monthly_date (schedule_date)",
      "FOREIGN KEY (client_id) REFERENCES erp_clients(id)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  shoots: {
    columns: {
      schedule_date: ["DATE", (r) => r.date],
      client_id: ["VARCHAR(64)", (r) => r.clientId || null],
      employee_id: ["VARCHAR(64)", (r) => r.assignee || null],
    },
    constraints: [
      "INDEX shoots_date (schedule_date)",
      "FOREIGN KEY (client_id) REFERENCES erp_clients(id)",
      "FOREIGN KEY (employee_id) REFERENCES erp_employees(id)",
    ],
  },
  audit: {
    columns: { timestamp: ["VARCHAR(40)", (r) => r.timestamp] },
    constraints: ["INDEX audit_time (timestamp)"],
  },
};
export const migrations = [
  "CREATE TABLE IF NOT EXISTS schema_migrations (version INT PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS workspace_state (name VARCHAR(32) PRIMARY KEY, payload JSON NOT NULL, revision BIGINT NOT NULL DEFAULT 1)",
  ...Object.entries(tables).map(
    ([name, def]) =>
      "CREATE TABLE IF NOT EXISTS erp_" +
      name +
      " (id VARCHAR(64) PRIMARY KEY,payload JSON NOT NULL,row_version BIGINT NOT NULL DEFAULT 1," +
      Object.entries(def.columns)
        .map(([key, [type]]) => key + " " + type + " NULL,")
        .join("") +
      "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP" +
      (def.constraints?.length ? "," + def.constraints.join(",") : "") +
      ") ENGINE=InnoDB",
  ),
  "CREATE TABLE IF NOT EXISTS auth_accounts (user_id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) NOT NULL UNIQUE,password_hash VARCHAR(255) NOT NULL,FOREIGN KEY (user_id) REFERENCES erp_users(id) ON DELETE CASCADE) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS auth_sessions (token_hash CHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,csrf_token VARCHAR(64) NOT NULL,expires_at DATETIME NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,INDEX session_expiry (expires_at),FOREIGN KEY (user_id) REFERENCES auth_accounts(user_id) ON DELETE CASCADE) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS api_requests (user_id VARCHAR(64) NOT NULL,request_id VARCHAR(64) NOT NULL,body_hash CHAR(64) NOT NULL,response JSON NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,request_id),INDEX request_age(created_at)) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS cms_messages (id VARCHAR(64) PRIMARY KEY,payload JSON NOT NULL) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS cms_subscribers (id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) NOT NULL UNIQUE,payload JSON NOT NULL) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS cms_media (id VARCHAR(64) PRIMARY KEY,payload JSON NOT NULL) ENGINE=InnoDB",
  "CREATE TABLE IF NOT EXISTS uploads (id VARCHAR(64) PRIMARY KEY,filename VARCHAR(100) NOT NULL,owner_id VARCHAR(64) NOT NULL,scope VARCHAR(16) NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB",
];
