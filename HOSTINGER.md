# Deploy Mannai360 on Hostinger Business

This project runs one Express app serving both the React `dist` build and `/api`, with MySQL. Upload the full source project; uploading only `dist` will not run login, CMS, or ERP.

## 1. Create the app and database

In hPanel, choose Websites → Create site → Web App, then import the repository or upload a source archive. Select an Express/Node application, Node 22.12+ or 24, install command `npm ci`, build command `npm run build`, and start command `npm start` (entry file `server/index.js` if requested). Preserve the platform's assigned `PORT`. The project root must be the application working directory.

Create a MySQL database and database user in hPanel. Copy the complete prefixed database/user names. Hostinger's current Node/MySQL instructions specify `127.0.0.1`, not `localhost`. Use the host shown for the actual database if support supplies a different one. Do not enable public database access simply for the deployed app.

Official instructions: [Node web app deployment](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) and [MySQL connection](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/).

## 2. Configure server environment

Set these in the web app environment panel; never prefix secrets with `VITE_`:

| Variable                            | Value                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                          | `production`                                                                                              |
| `APP_ORIGIN`                        | Exact canonical HTTPS origin, e.g. `https://mannai360.com`, without trailing slash                        |
| `DB_HOST`                           | `127.0.0.1` for Hostinger's documented local MySQL setup                                                  |
| `DB_PORT`                           | `3306`                                                                                                    |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Values from hPanel                                                                                        |
| `DB_SSL`                            | `false` for local database; `true` for remote TLS connections with trusted CA                             |
| `UPLOAD_DIR`                        | Absolute writable persistent directory outside the deployed source/public directory                       |
| `ADMIN_EMAIL`, `ADMIN_NAME`         | Initial administrator identity                                                                            |
| `ADMIN_PASSWORD`                    | Unique 12–128 character password, only needed for initial seed                                            |
| `TRUST_PROXY`                       | `1` only after confirming exactly one trusted proxy hop; otherwise keep `0` and verify client IP handling |

Do not set `DB_SOCKET` on Hostinger unless explicitly instructed by the provider. It is optional for local Unix-socket development. Remote MySQL 8 connections need TLS; do not enable untrusted RSA key retrieval to bypass connection errors.

For contact email notifications, set `RESEND_API_KEY`, `RESEND_FROM`, and `MAIL_TO` in the app environment. `RESEND_FROM` must use a sender domain verified in Resend. Until these are set, contact messages are saved in MySQL but no notification is sent. Do not upload the local `.env` file.

Confirm with hPanel/support which writable directory survives deployment and is included in backups. Upload persistence has **not** been verified on this client's account. If no persistent directory is available, replace `server/routes/uploads.js` with private object storage before accepting real uploads. Private receipts must retain authorization checks; do not expose the upload directory directly through a public URL.

Redirect alternate domains (including www if unused) to `APP_ORIGIN`. Browser writes enforce that origin, and production cookies require HTTPS.

## 3. Initialize once

From an SSH/application terminal with Node available, in the project root, and with the same environment variables supplied to the running app:

```sh
npm run db:migrate
npm run db:seed
npm run build
```

The seed refuses to overwrite existing application data. Without `--demo`, ERP starts empty with only the configured administrator. Public website example content is included; ERP records and ERP financial identities start empty. Replace public examples with verified client content before launch. Do not use `--demo` on the client's production database. Remove `ADMIN_PASSWORD` from the running environment after initialization. The initial login is the email/password you configured, not `admin123`.

hPanel app environment variables may not automatically appear in an SSH shell. If necessary, use a protected server-only `.env` file with mode `600`, outside the public directory, and invoke commands with `ENV_FILE=/absolute/private/path/.env`. Never commit or package this file. If the account does not expose a Node-capable terminal, ask Hostinger support for its supported one-time migration command workflow; do not create a public setup endpoint.

Restart/redeploy the application through hPanel after configuration. Check `/api/health` returns `{"ok":true}`. Open `/admin/login`, edit website content, reload in a separate browser, submit a contact message, create an ERP user, and test a private image and invoice/payment. Verify uploaded images survive a redeploy before launch. No live deployment or account access was performed during development.

## 4. Operations

- Back up **both** MySQL and `UPLOAD_DIR`. Use hPanel/phpMyAdmin export or a supported scheduled database backup. Keep backups outside the public directory, restrict access, and test restoring to a separate database.
- For scheduled recurring billing, configure a daily server cron running `npm run jobs:recurring` from the project root with the server environment. The command is idempotent and also prunes expired sessions and old request keys. No cron is installed automatically. Manual Run due invoices remains available.
- Use a schema-management account for migrations; runtime needs SELECT/INSERT/UPDATE/DELETE on this application's database. Ensure backup permissions are available only to the backup process.
- Each user gets a distinct account under ERP → Team & roles. Password resets revoke sessions. Accounts expire sessions after eight hours; deactivation blocks access immediately.
- Uploaded file deletion is not automatic when removing a media-library entry, to preserve existing links. Plan retention and orphan cleanup with verified reference checks.
- Rate limits are process-local. Run a single app instance with the current implementation; add a shared limiter before horizontal scaling. Database writes are serialized per workspace to keep workflows atomic; larger datasets should move from full snapshots to targeted SQL queries.
- Invoice email remains explicitly simulated. Configure an email provider and delivery/audit handling before offering real delivery. Replace sample company details, tax IDs, legal text and marketing claims before launch.

## Release checks

Run `npm test`, `npm run test:server` with an isolated test database (see README), and `npm run build`. Existing React Router v6 dependency advisories are documented in README and remain a deployment follow-up; do not treat this local integration as a security audit or verified client deployment.
