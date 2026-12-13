import test from "node:test";
import assert from "node:assert/strict";
import {
  readData,
  saveRecord,
  deleteRecord,
  subscribe,
  submitMessage,
  updateData,
} from "./mockStore.js";
import { login, logout, authenticated, changePassword } from "./mockAuth.js";
const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: (key) => memory.delete(key),
};
globalThis.window = new EventTarget();
test.beforeEach(() => memory.clear());
test("seeds are independent and CRUD persists without losing other collections", () => {
  const first = readData();
  first.settings.company = "Changed";
  assert.equal(readData().settings.company, "Mannai360");
  saveRecord("services", { title: "New service", visible: true });
  const item = readData().services.at(-1);
  assert.ok(item.id);
  saveRecord("services", { ...item, title: "Updated" });
  assert.equal(readData().services.at(-1).title, "Updated");
  deleteRecord("services", item.id);
  assert.equal(readData().services.length, 4);
  assert.equal(readData().clients.length, 5);
});
test("public submissions reach inbox and newsletter deduplicates normalized email", () => {
  submitMessage({
    name: "Test visitor",
    email: "visitor@example.com",
    subject: "New project",
    message: "We need a new website.",
  });
  const message = readData().messages[0];
  assert.equal(message.read, false);
  saveRecord("messages", { ...message, read: true });
  assert.equal(readData().messages[0].read, true);
  subscribe("Hello@Example.com");
  assert.throws(() => subscribe(" hello@example.com "), /already subscribed/);
  assert.equal(readData().subscribers.length, 1);
});
test("nested home edits and activity are persisted", () => {
  updateData((data) => {
    data.home.stats[0].value = 150;
    data.home.showClients = false;
  });
  assert.equal(readData().home.stats[0].value, 150);
  assert.equal(readData().home.showClients, false);
  assert.equal(readData().activity.length, 2);
});
test("storage quota failure preserves previous data", () => {
  saveRecord("clients", { name: "Before" });
  const original = localStorage.setItem;
  localStorage.setItem = () => {
    throw new Error("quota");
  };
  assert.throws(
    () => saveRecord("clients", { name: "After" }),
    /storage is full/,
  );
  localStorage.setItem = original;
  assert.equal(readData().clients.at(-1).name, "Before");
});
test("auth rejects invalid login, handles expiry and changes password", () => {
  assert.throws(() => login("admin@mannai360.com", "wrong"), /incorrect/);
  assert.equal(authenticated(), false);
  login("admin@mannai360.com", "admin123");
  assert.equal(authenticated(), true);
  logout();
  assert.equal(authenticated(), false);
  assert.throws(() => changePassword("wrong", "newpassword"), /incorrect/);
  changePassword("admin123", "newpassword");
  assert.throws(() => login("admin@mannai360.com", "admin123"));
  login("admin@mannai360.com", "newpassword");
  assert.equal(authenticated(), true);
  localStorage.setItem(
    "mannai360:session",
    btoa(JSON.stringify({ alg: "none" })) +
      "." +
      btoa(
        JSON.stringify({
          sub: "admin@mannai360.com",
          exp: Math.floor(Date.now() / 1000) - 1,
        }),
      ) +
      ".",
  );
  assert.equal(authenticated(), false);
});
