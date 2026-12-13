import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import sharp from "sharp";
import { app } from "../app.js";
import { pool } from "../db/pool.js";
import { config } from "../config.js";
import { sanitizeRecord } from "../routes/erp.js";

test("Account fields never persist plaintext passwords", () => {
  const row = sanitizeRecord("users", {
    name: "Test",
    email: "test@example.com",
    role: "Employee",
    active: true,
    password: "secret-passphrase",
  });
  assert.equal(Object.hasOwn(row, "password"), false);
});

test(
  "MySQL API: authentication, permissions, persistence, conflicts, payments and uploads",
  { skip: process.env.RUN_DB_TESTS !== "true" },
  async (t) => {
    assert.match(
      config.db.database,
      /_test$/,
      "Run only against an isolated test database",
    );
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(async () => {
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
    });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function call(
      path,
      { method = "GET", body, session, csrf = true } = {},
    ) {
      const headers = { Origin: config.origin };
      if (session) {
        headers.Cookie = session.cookie;
        if (csrf) headers["X-CSRF-Token"] = session.csrfToken;
      }
      if (body && !(body instanceof FormData))
        headers["Content-Type"] = "application/json";
      const response = await fetch(base + path, {
        method,
        headers,
        body:
          body instanceof FormData
            ? body
            : body
              ? JSON.stringify(body)
              : undefined,
      });
      const data = response.headers.get("content-type")?.includes("json")
        ? await response.json()
        : await response.arrayBuffer();
      return {
        status: response.status,
        data,
        cookie: response.headers.get("set-cookie"),
      };
    }
    async function login(email, password) {
      const r = await call("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.match(r.cookie, /HttpOnly/);
      return { cookie: r.cookie.split(";")[0], csrfToken: r.data.csrfToken };
    }
    const admin = await login(
      process.env.ADMIN_EMAIL,
      process.env.ADMIN_PASSWORD,
    );
    const mutate = (body, session = admin) =>
      call("/erp/mutate", {
        method: "POST",
        session,
        body: { requestId: crypto.randomUUID(), ...body },
      });
    const bootstrap = async () => {
      const r = await call("/erp/bootstrap", { session: admin });
      assert.equal(r.status, 200);
      return r.data.data;
    };
    await t.test(
      "Anonymous access and CSRF are enforced; public content excludes submissions",
      async () => {
        assert.equal((await call("/erp/bootstrap")).status, 401);
        const publicData = (await call("/content")).data;
        assert.equal(publicData.messages, undefined);
        assert.equal(publicData.subscribers, undefined);
        assert.equal(
          (
            await call("/erp/mutate", {
              method: "POST",
              session: admin,
              csrf: false,
              body: {},
            })
          ).status,
          403,
        );
      },
    );
    const email = `qa-${crypto.randomUUID()}@example.com`,
      password = "Integration-test-password-42";
    let user;
    await t.test(
      "Individual employee login cannot access CMS, payroll or accounts",
      async () => {
        const data = await bootstrap();
        const r = await mutate({
          action: "saveRecord",
          collection: "users",
          record: {
            name: "API test employee",
            email,
            password,
            role: "Employee",
            employeeId: data.employees[0].id,
            active: true,
          },
        });
        assert.equal(r.status, 200, JSON.stringify(r.data));
        user = r.data.result;
        assert.equal(user.password, undefined);
        const employee = await login(email, password);
        assert.equal(
          (await call("/admin/content", { session: employee })).status,
          403,
        );
        assert.equal(
          (await mutate({ action: "savePermissions", args: [{}] }, employee))
            .status,
          403,
        );
        assert.equal(
          (await mutate({ action: "runPayroll", args: ["2031-01"] }, employee))
            .status,
          403,
        );
        const [rows] = await pool.execute(
          "SELECT payload FROM erp_users WHERE id=?",
          [user.id],
        );
        assert.ok(!JSON.stringify(rows).includes(password));
      },
    );
    await t.test(
      "Optimistic versions reject stale writes and preserve committed record",
      async () => {
        const row = (await bootstrap()).users.find((x) => x.id === user.id);
        const body = {
          action: "saveRecord",
          collection: "users",
          record: { ...row, name: "Updated API employee" },
          expectedVersion: row._version,
        };
        assert.equal((await mutate(body)).status, 200);
        assert.equal((await mutate(body)).status, 409);
        assert.equal(
          (await bootstrap()).users.find((x) => x.id === user.id).name,
          "Updated API employee",
        );
      },
    );
    await t.test(
      "Payment idempotency and database transaction prevent concurrent overpayment",
      async () => {
        const data = await bootstrap();
        const template = data.quotations[0];
        assert.ok(template);
        const created = await mutate({
          action: "saveRecord",
          collection: "quotations",
          record: { ...template, id: undefined, status: "Accepted" },
        });
        assert.equal(created.status, 200, JSON.stringify(created.data));
        const quote = created.data.result;
        const converted = await mutate({
          action: "convertQuotation",
          args: [quote.id],
        });
        assert.equal(converted.status, 200, JSON.stringify(converted.data));
        const invoice = converted.data.result;
        const body = {
          action: "recordPayment",
          args: [
            invoice.id,
            {
              amount: 1,
              date: new Date().toISOString().slice(0, 10),
              method: "UPI",
              reference: "QA",
            },
          ],
          requestId: crypto.randomUUID(),
        };
        const results = await Promise.all([mutate(body), mutate(body)]);
        assert.deepEqual(
          results.map((r) => r.status),
          [200, 200],
        );
        assert.equal(
          (await bootstrap()).payments.filter((p) => p.invoiceId === invoice.id)
            .length,
          1,
        );
        const [before] = await pool.query(
          "SELECT COUNT(*) AS n FROM erp_payments",
        );
        const failed = await mutate({
          ...body,
          requestId: crypto.randomUUID(),
          args: [invoice.id, { ...body.args[1], amount: 999999999 }],
        });
        assert.equal(failed.status, 400);
        const [after] = await pool.query(
          "SELECT COUNT(*) AS n FROM erp_payments",
        );
        assert.equal(after[0].n, before[0].n);
      },
    );
    await t.test(
      "Public contact persists and CMS revisions prevent lost updates",
      async () => {
        assert.equal(
          (
            await call("/contact", {
              method: "POST",
              body: {
                name: "API Test",
                email,
                subject: "Integration test",
                message: "Please discuss our website project.",
              },
            })
          ).status,
          201,
        );
        const cms = (await call("/admin/content", { session: admin })).data;
        assert.ok(cms.messages.some((m) => m.email === email));
        const body = {
          action: "patch",
          revision: cms._revision,
          changes: { settings: cms.settings },
        };
        assert.equal(
          (
            await call("/admin/content", {
              method: "POST",
              session: admin,
              body,
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await call("/admin/content", {
              method: "POST",
              session: admin,
              body,
            })
          ).status,
          409,
        );
        assert.equal(
          (await call("/newsletter", { method: "POST", body: { email } }))
            .status,
          201,
        );
        assert.equal(
          (await call("/newsletter", { method: "POST", body: { email } }))
            .status,
          409,
        );
      },
    );
    await t.test(
      "Raster upload is re-encoded and private receipt denies anonymous access",
      async () => {
        const bytes = await sharp({
          create: { width: 10, height: 10, channels: 3, background: "#008080" },
        })
          .png()
          .toBuffer();
        const form = new FormData();
        form.set("scope", "expense");
        form.set(
          "file",
          new Blob([bytes], { type: "image/png" }),
          "receipt.png",
        );
        const r = await call("/uploads", {
          method: "POST",
          session: admin,
          body: form,
        });
        assert.equal(r.status, 201, JSON.stringify(r.data));
        assert.equal((await call(r.data.url.replace("/api", ""))).status, 401);
        assert.equal(
          (await call(r.data.url.replace("/api", ""), { session: admin }))
            .status,
          200,
        );
        const invalid = new FormData();
        invalid.set("scope", "cms");
        invalid.set(
          "file",
          new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], {
            type: "image/svg+xml",
          }),
          "test.svg",
        );
        assert.equal(
          (
            await call("/uploads", {
              method: "POST",
              session: admin,
              body: invalid,
            })
          ).status,
          400,
        );
      },
    );
    await t.test("Password reset revokes existing sessions", async () => {
      const employee = await login(email, password);
      assert.equal(
        (
          await call("/auth/users/" + user.id + "/password", {
            method: "POST",
            session: admin,
            body: { password: password + "-new" },
          })
        ).status,
        200,
      );
      assert.equal(
        (await call("/erp/bootstrap", { session: employee })).status,
        401,
      );
    });
  },
);
