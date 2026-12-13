import { useState } from "react";
import { Link } from "react-router-dom";
import { useErp } from "../../context/ErpAuthContext";
import ResourcePage from "../../components/ResourcePage";
import { monthNow, today } from "../../utils/format";
export default function Monthly() {
  const { data } = useErp();
  const [month, setMonth] = useState(monthNow);
  const plans = (data.monthly || []).filter((r) => r.date.startsWith(month));
  const entries = [
    ...plans.map((r) => ({ ...r, kind: "Plan" })),
    ...(data.shoots || [])
      .filter((r) => r.date.startsWith(month))
      .map((r) => ({ ...r, kind: "Shoot" })),
  ].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  const [year, number] = month.split("-").map(Number);
  const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const days = new Date(year, number, 0).getDate();
  return (
    <>
      <section
        className="erp-card"
        aria-label="Monthly calendar"
        style={{ marginBottom: 24 }}
      >
        <div className="erp-filterbar">
          <label>
            Month
            <input
              type="month"
              aria-label="Schedule month"
              value={month}
              onChange={(e) => {
                if (/^\d{4}-\d{2}$/.test(e.target.value))
                  setMonth(e.target.value);
              }}
            />
          </label>
          <button
            className="button secondary"
            onClick={() => setMonth(monthNow())}
          >
            This month
          </button>
          <p>
            {entries.length} scheduled {entries.length === 1 ? "item" : "items"}{" "}
            · IST
          </p>
        </div>
        <div className="schedule-calendar-scroll">
          <div className="schedule-calendar">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <strong className="schedule-weekday" key={day}>
                {day}
              </strong>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <div aria-hidden="true" key={"blank" + i} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = month + "-" + String(i + 1).padStart(2, "0");
              return (
                <section
                  className={
                    "schedule-day" + (date === today() ? " schedule-today" : "")
                  }
                  aria-label={date}
                  key={date}
                >
                  <time dateTime={date}>{i + 1}</time>
                  {entries
                    .filter((r) => r.date === date)
                    .map((r) => (
                      <div
                        className={
                          "schedule-entry " +
                          (r.kind === "Shoot" ? "schedule-shoot" : "")
                        }
                        key={r.kind + r.id}
                      >
                        <strong>{r.title}</strong>
                        <small>
                          {r.kind} · {r.startTime}–{r.endTime}
                        </small>
                        <small>
                          {r.status}
                          {r.location ? " · " + r.location : ""}
                        </small>
                        {r.kind === "Shoot" && (
                          <Link to="/admin/erp/shoots">Manage shoot</Link>
                        )}
                      </div>
                    ))}
                </section>
              );
            })}
          </div>
        </div>
        {!entries.length && (
          <p className="erp-notice">
            No schedules for this month. Add a schedule below or create a shoot.
          </p>
        )}
      </section>
      <ResourcePage
        name="monthly"
        rows={plans}
        newRecordValues={{
          date: month === monthNow() ? today() : month + "-01",
        }}
      />
    </>
  );
}
