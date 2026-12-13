import { app } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db/pool.js";
const server = app.listen(config.port, "0.0.0.0", () =>
  console.log("Mannai360 API listening on port " + config.port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await pool.end();
      process.exit(0);
    }),
  );
