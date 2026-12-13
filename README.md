# Mannai360

React 18 + Vite website, editable CMS, and ERP backed by Express and MySQL. Content and accounts persist across devices. The website includes editable example services, projects, clients, team, testimonials and statistics. ERP starts empty, with no demo employees, financial records or bank/tax identities.

## Local setup

Requires Node 22.12+ and MySQL 8+. Create a dedicated database and user, then:

```sh
npm ci
cp server/.env.example .env
# Edit .env with your database details and a unique ADMIN_PASSWORD (12+ characters).
npm run db:migrate
npm run db:seed
npm run dev:server
```

In another terminal run `npm run dev`, then open **http://localhost:5173**. The exact browser origin must match `APP_ORIGIN`; Vite proxies `/api` to port 3000. A backend connection failure is shown explicitly rather than silently using browser data. For local MySQL Unix sockets, optionally set `DB_SOCKET` to your socket path.

Demo fixtures are reserved for automated tests: `--demo` requires both `RUN_DB_TESTS=true` and a database name ending `_test`. Seeding never overwrites an initialized database. Normal initialization restores website example content while keeping ERP empty. Old localStorage data is not imported automatically.

Sign in at **/admin/login** using `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured at initialization. There is no default password. Website CMS requires Admin; other users are sent to their ERP workspace. Admin creates individual accounts and resets passwords under **ERP → Team & roles**. All users can change their own password from their name in the ERP top bar. A password change/reset invalidates existing sessions.

For production: `npm run build` then `npm start`; Express serves `dist` and API routes together. `npm run preview` serves only the frontend and is not the full production application. See [Hostinger Business deployment](HOSTINGER.md).

## Structure

```text
src/
  main.jsx                 Lazy routes, AuthProvider, SiteProvider
  components/              Shared UI, public header/footer
  context/                 API-backed authentication and CMS state
  pages/                   Public website, login, CMS/admin
  services/                Async API/auth/content adapters
  data/                    Explicit website seed content
  erp/                     Lazy ERP pages, forms, tables, permissions, reports
shared/erpEngine.js         Server-side ERP validation and workflow engine
server/
  app.js, index.js          Express API, CSP/security headers, production serving
  config.js, .env.example   Server configuration (never Vite secrets)
  routes/                  Auth, CMS, ERP mutations, protected uploads
  lib/                     Scrypt, session/CSRF/origin checks, input helpers
  db/                      MySQL schema, pool, transactions, repositories
  scripts/                 Idempotent migration, explicit seed, recurring job
  tests/                   Real MySQL/API integration tests
public/                    Static assets
HOSTINGER.md               Deployment, backup and operations guide
```

## Persistence and access

The frontend uses same-origin fetch with an HttpOnly session cookie and CSRF token. Server checks permissions for every protected operation; hiding a button is not the security boundary. Sessions are opaque random values stored hashed in MySQL. Passwords use salted scrypt. Login and public submissions are rate limited; production requires an HTTPS origin.

ERP entities have separate relational tables, foreign keys, uniqueness constraints and decimal money columns alongside JSON document payloads. Website page configuration uses JSON metadata; inbox, subscribers and media have separate tables. Per-workspace transaction locks make linked changes atomic. Optimistic row/content versions prevent stale edits. ERP mutation request IDs prevent the same request being applied twice. Full workspace loading favors a modest single-company installation; targeted SQL pagination/aggregation and shared rate limiting are future scaling work.

`GET /api/content` excludes inbox, subscribers, media-library metadata and audit activity. `GET /api/admin/content` and CMS mutations require Admin. `GET /api/erp/bootstrap` returns permitted records; `POST /api/erp/mutate` validates actions and role permissions. No database credentials or password hashes are returned to the browser.

Images up to 2 MB (JPEG/PNG/WebP) are decoded, resized and re-encoded as WebP. CMS images are public; receipts and employee images require authorization. Uploaded files live outside `dist`; both their metadata and files need backups. Removing a media entry retains the file for existing links.

## Verification

```sh
npm test
npm run test:server
npm run build
```

The original 19 mock-service regression tests remain as historical workflow coverage; mock adapters are not imported by the running app. Server tests include password-field filtering. Real integration tests are opt-in and require a **disposable database with a name ending `_test`**, migrated and seeded with `--demo`:

```sh
ENV_FILE=/absolute/path/test.env npm run db:migrate
ENV_FILE=/absolute/path/test.env npm run db:seed -- --demo
# test.env must contain RUN_DB_TESTS=true and initial administrator credentials.
ENV_FILE=/absolute/path/test.env npm run test:server
```

Integration tests create test records and verify sessions, server authorization, CSRF, private/public content, password reset revocation, optimistic conflicts, duplicate payment requests, rejected overpayment rollback, CMS/contact/newsletter persistence and image restrictions. Do not point tests at client data.

Local verification passed: 19 legacy regression tests, 9 server test results against real MySQL, and the production build. Chrome smoke checks covered real login, CMS edit/reload persistence, session reload, account password dialog, all 22 ERP pages, footer link and mobile navigation without uncaught runtime errors. These checks do not verify the client hosting environment.

Direct dependency versions and the lockfile are pinned. The pre-existing React Router 6.30.6 dependency chain has reported high/moderate advisories; a separate router-major upgrade and regression pass remains a production release follow-up. Run `npm audit` against current registry information before deployment.

## UI and ERP

Reusable Button, Card, Input, Modal, Table, Badge and SectionHeading components, per-page Helmet metadata, lazy routes, semantic forms, focus-trapped dialogs, reduced-motion support and responsive layouts are preserved. Fonts and stock photos require network access. Footer credit links to **https://uxonicdigital.com**.

See [ERP guide](src/erp/README.md) for payroll, billing and role workflows. Invoice email is still explicitly simulated; no external mail is sent. Scheduled recurring invoices require the documented server cron.

## Backend changes later

The requested mock-to-backend migration is now implemented using MySQL to match Hostinger. Keep UI callers behind `src/services` and `src/erp/services/erpApi.js`. If MongoDB is chosen later, replace the repository/schema layer and migrations, preserve API responses and authorization, and implement equivalent unique indexes, optimistic versions, idempotency and multi-document transactions. Use MongoDB Atlas or a compatible VPS rather than assuming Hostinger shared MySQL hosting runs MongoDB. Migrate IDs and references explicitly, then run the API/browser regression suite before switching production traffic.
