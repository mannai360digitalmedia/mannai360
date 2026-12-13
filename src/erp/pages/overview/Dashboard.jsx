import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  Users,
  CalendarCheck,
  Clock,
  SquareCheck,
  Contact,
  Wallet,
  Receipt,
  CreditCard,
  Activity,
} from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import {
  monthNow,
  today,
  addMonths,
  money,
  totals,
  paidAmount,
  daysInMonth,
} from "../../utils/format";
import PageHeading from "../../components/PageHeading";
import StatCard from "../../components/StatCard";
export default function Dashboard() {
  const { data, user, can } = useErp(),
    month = monthNow(),
    date = today();
  const payments = data.payments || [],
    expenses = data.expenses || [],
    attendance = data.attendance || [],
    leads = data.leads || [];
  const revenue = payments
    .filter((p) => p.date.startsWith(month))
    .reduce((s, p) => s + p.amount, 0);
  const expense = expenses
    .filter((e) => e.date.startsWith(month) && e.status === "Approved")
    .reduce((s, e) => s + e.amount + e.gst, 0);
  const months = Array.from({ length: 6 }, (_, i) =>
    addMonths(date.slice(0, 8) + "01", i - 5).slice(0, 7),
  );
  const financial = months.map((m) => ({
    month: new Date(m + "-01T12:00:00").toLocaleDateString("en-IN", {
      month: "short",
    }),
    Revenue: payments
      .filter((p) => p.date.startsWith(m))
      .reduce((s, p) => s + p.amount, 0),
    Expenses: expenses
      .filter((e) => e.date.startsWith(m) && e.status === "Approved")
      .reduce((s, e) => s + e.amount + e.gst, 0),
  }));
  const funnel = ["New", "Contacted", "Qualified", "Proposal", "Won"].map(
    (status) => ({
      status,
      count: leads.filter((l) => l.status === status).length,
    }),
  );
  const trend = daysInMonth(month)
    .filter((d) => d <= date)
    .slice(-10)
    .map((d) => ({
      date: d.slice(-2),
      Present: attendance.filter(
        (a) => a.date === d && ["Present", "WFH"].includes(a.status),
      ).length,
      Absent: attendance.filter((a) => a.date === d && a.status === "Absent")
        .length,
    }));
  const stats = [
    [
      "employees",
      "Total employees",
      data.employees?.filter((e) => e.status === "Active").length || 0,
      "Active team members",
      Users,
    ],
    [
      "attendance",
      "Present today",
      attendance.filter(
        (a) => a.date === date && ["Present", "WFH"].includes(a.status),
      ).length,
      "Including work from home",
      CalendarCheck,
    ],
    [
      "leave",
      "Pending leaves",
      data.leave?.filter((l) => l.status === "Pending").length || 0,
      "Awaiting your review",
      Clock,
    ],
    [
      "tasks",
      "Open tasks",
      data.tasks?.filter((t) => t.status !== "Done").length || 0,
      "Across active projects",
      SquareCheck,
    ],
    [
      "leads",
      "New leads",
      leads.filter((l) => l.status === "New").length,
      "Conversations to start",
      Contact,
    ],
    [
      "invoices",
      "Revenue this month",
      money(revenue),
      "Payments received · cash basis",
      Wallet,
    ],
    [
      "invoices",
      "Pending invoices",
      data.invoices?.filter(
        (i) =>
          i.status !== "Draft" && totals(i).total > paidAmount(i, payments),
      ).length || 0,
      "Outstanding balances",
      Receipt,
    ],
    [
      "expenses",
      "Expenses this month",
      money(expense),
      "Approved expenses, tax included",
      CreditCard,
    ],
  ];
  return (
    <>
      <PageHeading
        eyebrow="OVERVIEW / DASHBOARD"
        title={"Hello, " + user.name.split(" ")[0] + "."}
        description="A clearer picture of your business, from every angle."
      />
      <div className="erp-stat-grid">
        {stats
          .filter(([module]) => can(module))
          .map(([module, label, value, note, icon]) => (
            <StatCard
              key={label}
              label={label}
              value={value}
              note={note}
              icon={icon}
            />
          ))}
      </div>
      <div className="erp-charts">
        {can("invoices") && (
          <section className="erp-card">
            <h2>Revenue & expenses</h2>
            <p>How your business is moving · Last 6 months</p>
            <div
              className="erp-chart"
              role="img"
              aria-label="Monthly cash receipts and approved expenses"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={financial}
                  margin={{ left: 0, right: 10, top: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="revenueFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#60a5fa"
                        stopOpacity={0.25}
                      />
                      <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e8edf5"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#8491a4" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#8491a4" }}
                    tickFormatter={(v) =>
                      v >= 1000 ? "₹" + v / 1000 + "k" : "₹" + v
                    }
                  />
                  <Tooltip
                    formatter={(v) => money(v)}
                    contentStyle={{
                      borderRadius: 10,
                      borderColor: "#e3eaf5",
                      fontSize: 12,
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="Revenue"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#revenueFill)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="Expenses"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="transparent"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="erp-chart-summary">
              This month: {money(revenue)} received · {money(expense)} spent
            </p>
          </section>
        )}
        {can("leads") && (
          <section className="erp-card">
            <h2>Your lead pipeline</h2>
            <p>Every opportunity, one step closer</p>
            <div
              className="erp-chart"
              role="img"
              aria-label={funnel
                .map((f) => f.status + ": " + f.count)
                .join(", ")}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnel}
                  layout="vertical"
                  margin={{ left: 5, right: 20 }}
                >
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={65}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="#7fa8f5"
                    radius={[0, 5, 5, 0]}
                    barSize={20}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
      </div>
      <div className="erp-grid-two">
        {can("attendance") && (
          <section className="erp-card">
            <h2>Showing up, together</h2>
            <p>Attendance · Last 10 recorded calendar days</p>
            <div className="erp-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e8edf5"
                  />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="Present"
                    fill="#8eb6fa"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="Absent"
                    fill="#f6cc7c"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
        <section className="erp-card">
          <h2>{can("audit") ? "Recent activity" : "Your open work"}</h2>
          <p>
            {can("audit")
              ? "The latest across your workspace"
              : "Keep the next step in focus"}
          </p>
          {can("audit")
            ? (data.audit || []).slice(0, 5).map((a) => (
                <div className="erp-activity" key={a.id}>
                  <span className="erp-activity-icon">
                    <Activity size={16} />
                  </span>
                  <div>
                    <p>{a.detail}</p>
                    <small>
                      {a.user} ·{" "}
                      {new Date(a.timestamp).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </small>
                  </div>
                </div>
              ))
            : (data.tasks || [])
                .filter((t) => t.status !== "Done")
                .slice(0, 5)
                .map((t) => (
                  <div className="erp-activity" key={t.id}>
                    <SquareCheck size={18} />
                    <div>
                      <p>{t.title}</p>
                      <small>
                        {t.status} · Due {t.dueDate}
                      </small>
                    </div>
                  </div>
                ))}
        </section>
      </div>
    </>
  );
}
