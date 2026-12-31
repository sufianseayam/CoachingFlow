import { Pool } from "pg";

export function createPool(connectionString?: string) {
  // Never fall back to a different database from the shell's PG* settings.
  if (!connectionString) return undefined;

  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 1_500,
    query_timeout: 1_500,
    statement_timeout: 1_500,
  });

  // A dropped idle connection should not take down Express or reveal its URL.
  pool.on("error", () => console.warn("An idle database connection closed."));
  return pool;
}
