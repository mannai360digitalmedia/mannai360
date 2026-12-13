import { useState } from "react";
import { useErp } from "../context/ErpAuthContext";
import ResourcePage from "./ResourcePage";
import StatCard from "./StatCard";
import StatusBadge from "./StatusBadge";
import {
  monthNow,
  today,
  daysInMonth,
  dateRange,
  workdays,
} from "../utils/format";
import { checkAttendance, reviewRequest } from "../services/erpApi";
export default function PeopleWorkspace({ name }) {
  const { data, user, can, run } = useErp();
  const [month, setMonth] = useState(monthNow()),
    [employee, setEmployee] = useState(
      user.employeeId || data.employeeOptions[0]?.id || "",
    ),
    [week, setWeek] = useState(today());
  const rows = (data[name] || []).filter((row) =>
    name === "timesheets"
      ? row.date >= week &&
        row.date <=
          new Date(new Date(week + "T12:00:00Z").getTime() + 6 * 86400000)
            .toISOString()
            .slice(0, 10)
      : name === "leave"
        ? row.startDate <= month + "-31" && row.endDate >= month + "-01"
        : row.date?.startsWith(month),
  );
  const records = data.attendance || [];
  const forEmployee = records.filter(
    (r) => r.employeeId === employee && r.date.startsWith(month),
  );
  const leaveRows = (data.leave || []).filter(
    (l) => l.employeeId === employee && l.status === "Approved",
  );
  const approve = (row) =>
    can(name, "edit") &&
    user.role !== "Employee" &&
    ["Submitted", "Pending"].includes(row.status) && (
      <>
        <button
          className="button secondary"
          onClick={() =>
            run(
              () => reviewRequest(name, row.id, "Approved"),
              "Request approved",
            ).catch(() => {})
          }
        >
          Approve
        </button>
        <button
          className="button secondary"
          onClick={() =>
            run(
              () => reviewRequest(name, row.id, "Rejected"),
              "Request rejected",
            ).catch(() => {})
          }
        >
          Reject
        </button>
      </>
    );
  const calendar = name === "attendance" || name === "leave";
  return (
    <ResourcePage
      name={name}
      rows={rows}
      extraActions={approve}
      after={
        calendar && (
          <div className="erp-card" style={{ marginTop: 24 }}>
            <h2>
              {name === "attendance" ? "Monthly attendance" : "Leave calendar"}
            </h2>
            <p>
              {data.employeeOptions.find((e) => e.id === employee)?.name} ·{" "}
              {month}
            </p>
            <div className="erp-calendar">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div className="erp-calendar-label" key={d}>
                  {d}
                </div>
              ))}
              {Array.from(
                { length: new Date(month + "-01T12:00:00").getDay() },
                (_, i) => (
                  <span key={"pad" + i} />
                ),
              )}
              {daysInMonth(month).map((date) => {
                const record = forEmployee.find((r) => r.date === date);
                const leave = (data.leave || []).find(
                  (l) =>
                    l.employeeId === employee &&
                    l.status !== "Rejected" &&
                    l.startDate <= date &&
                    l.endDate >= date,
                );
                return (
                  <div
                    key={date}
                    className={
                      record?.status === "Present"
                        ? "present"
                        : record?.status === "Absent"
                          ? "absent"
                          : ""
                    }
                  >
                    <strong>{Number(date.slice(-2))}</strong>
                    {name === "attendance" && record ? (
                      <StatusBadge status={record.status} />
                    ) : leave ? (
                      <StatusBadge status={leave.type + " · " + leave.status} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )
      }
    >
      <div className="erp-filterbar">
        {name === "timesheets" ? (
          <label>
            Week starting
            <input
              type="date"
              value={week}
              onChange={(e) => setWeek(e.target.value || today())}
            />
          </label>
        ) : (
          <label>
            Month
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value || monthNow())}
            />
          </label>
        )}
        <label>
          Employee summary
          <select
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          >
            {data.employeeOptions
              .filter(
                (e) => user.role !== "Employee" || e.id === user.employeeId,
              )
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </select>
        </label>
        {name === "attendance" && (
          <>
            <button
              className="button secondary"
              disabled={!can("attendance", "create")}
              onClick={() =>
                run(() => checkAttendance(employee, "in"), "Checked in").catch(
                  () => {},
                )
              }
            >
              Check in today
            </button>
            <button
              className="button secondary"
              disabled={!can("attendance", "edit")}
              onClick={() =>
                run(
                  () => checkAttendance(employee, "out"),
                  "Checked out",
                ).catch(() => {})
              }
            >
              Check out today
            </button>
          </>
        )}
      </div>
      {name === "attendance" && (
        <div className="erp-stat-grid">
          <StatCard
            label="Present / WFH"
            value={
              forEmployee.filter((r) => ["Present", "WFH"].includes(r.status))
                .length
            }
          />
          <StatCard
            label="Half-days"
            value={forEmployee.filter((r) => r.status === "Half-day").length}
          />
          <StatCard
            label="Absent"
            value={forEmployee.filter((r) => r.status === "Absent").length}
          />
          <StatCard
            label="Unrecorded weekdays to date"
            value={
              workdays(month).filter(
                (d) => d <= today() && !forEmployee.some((r) => r.date === d),
              ).length
            }
          />
        </div>
      )}
      {name === "leave" && (
        <div className="erp-stat-grid">
          {Object.entries({ Casual: 12, Sick: 6, Paid: 18 }).map(
            ([type, total]) => (
              <StatCard
                key={type}
                label={type + " leave remaining"}
                value={
                  total -
                  leaveRows
                    .filter((l) => l.type === type)
                    .reduce(
                      (sum, l) =>
                        sum +
                        dateRange(l.startDate, l.endDate).filter((date) =>
                          date.startsWith(month.slice(0, 4)),
                        ).length,
                      0,
                    )
                }
                note="Annual calendar-day allowance"
              />
            ),
          )}
        </div>
      )}
      {name === "timesheets" && (
        <div className="erp-stat-grid">
          <StatCard
            label="Hours this week"
            value={rows.reduce((s, r) => s + Number(r.hours), 0)}
          />
          <StatCard
            label="Awaiting review"
            value={rows.filter((r) => r.status === "Submitted").length}
          />
        </div>
      )}
    </ResourcePage>
  );
}
