import test from "node:test";
import assert from "node:assert/strict";
import { emptyErp, emptyWebsite } from "../db/initial.js";
import { tables } from "../db/schema.js";
test("Production initialization has no demo business records or financial identities", () => {
  const erp = emptyErp(),
    site = emptyWebsite();
  for (const key of Object.keys(tables)) assert.deepEqual(erp[key], []);
  for (const key of [
    "clients",
    "projects",
    "team",
    "services",
    "testimonials",
    "messages",
    "subscribers",
    "media",
  ])
    assert.deepEqual(site[key], []);
  for (const key of [
    "gstin",
    "pan",
    "bankName",
    "accountNumber",
    "ifsc",
    "email",
    "phone",
    "address",
  ])
    assert.equal(erp.company[key], "");
  assert.equal(erp.company.nextInvoice, 1);
  assert.ok(erp.permissions.Admin);
  assert.deepEqual(site.home.stats, []);
  assert.equal(site.home.image, "");
  for (const key of ["email", "phone", "address"])
    assert.equal(site.settings[key], "");
});

test("Website examples are restored independently of the empty ERP", async () => {
  const { initialWebsite } = await import("../db/initial.js");
  const website = await initialWebsite();
  for (const name of [
    "services",
    "projects",
    "clients",
    "team",
    "testimonials",
  ])
    assert.ok(website[name].length > 0);
  assert.ok(website.home.stats.length > 0);
  for (const name of ["messages", "subscribers", "media"])
    assert.deepEqual(website[name], []);
  for (const name of Object.keys(tables))
    assert.deepEqual(emptyErp()[name], []);
});
