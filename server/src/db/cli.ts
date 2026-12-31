import { readConfig } from "../config/env.js";
import { createPool } from "./pool.js";
import { migrate } from "./migrate.js";

const pool = createPool(readConfig(process.env).DATABASE_URL);
if (!pool) throw new Error("Set DATABASE_URL in server/.env");
try {
  const applied = await migrate(pool);
  console.log(applied.length ? "Applied " + applied.join(", ") : "Schema is up to date.");
} catch (error) {
  console.error(error instanceof Error && error.message.startsWith("Applied migration changed:")
    ? error.message : "Migration failed. Check the database connection and schema.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
