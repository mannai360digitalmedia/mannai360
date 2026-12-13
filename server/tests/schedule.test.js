import test from "node:test";
import assert from "node:assert/strict";
import { emptyErp } from "../db/initial.js";
import { createErpEngine } from "../../shared/erpEngine.js";
import { sanitizeRecord } from "../routes/erp.js";
function setup() {
  const data = emptyErp();
  const user = { id: "admin", role: "Admin", name: "Admin", active: true };
  data.users = [user, { id: "employee", role: "Employee", active: true }];
  return { data, user };
}
const record = {
  title: "Client shoot",
  date: "2026-12-15",
  startTime: "10:00",
  endTime: "12:00",
  clientId: "",
  assignee: "",
  location: "Studio",
  status: "Planned",
  notes: "",
};
test("Monthly and shoot records support validated CRUD and auditing", () => {
  const { data, user } = setup();
  const engine = createErpEngine(data, user);
  for (const collection of ["monthly", "shoots"]) {
    const row = engine.saveRecord(
      collection,
      sanitizeRecord(collection, record),
    );
    assert.equal(engine.getData()[collection].length, 1);
    engine.saveRecord(collection, { ...row, status: "Confirmed" });
    assert.equal(engine.getData()[collection][0].status, "Confirmed");
    engine.deleteRecord(collection, row.id);
    assert.equal(engine.getData()[collection].length, 0);
  }
  assert.equal(engine.snapshot().audit.length, 6);
});
test("Schedule validation rejects invalid dates, time ranges, statuses and references", () => {
  for (const changes of [
    { date: "2026-02-30" },
    { startTime: "25:00" },
    { endTime: "09:00" },
    { endTime: "10:00" },
    { status: "Unknown" },
    { title: " " },
    { clientId: "missing" },
  ]) {
    const { data, user } = setup();
    assert.throws(() =>
      createErpEngine(data, user).saveRecord("shoots", {
        ...record,
        ...changes,
      }),
    );
  }
});
test("Schedule endpoints enforce role access", () => {
  const { data } = setup();
  const engine = createErpEngine(data, data.users[1]);
  assert.equal(engine.getData().shoots, undefined);
  assert.throws(() => engine.saveRecord("shoots", record), /Your role cannot/);
});
