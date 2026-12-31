import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import type { TestContext } from "node:test";
import { Pool } from "pg";
import { authConfig } from "../../src/modules/auth/tokens.js";
import { createApp } from "../../src/app.js";
import { migrate } from "../../src/db/migrate.js";

export async function fixture(t: TestContext) {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString || connectionString === process.env.DATABASE_URL) throw Error("Separate TEST_DATABASE_URL required");
  const target = new URL(connectionString);
  if (target.pathname !== "/coachingflow_test" || target.search ||
      !["127.0.0.1","localhost","[::1]"].includes(target.hostname) ||
      (process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).pathname === target.pathname)) {
    throw Error("Expected isolated local coachingflow_test");
  }
  const schema = "cf_" + randomBytes(10).toString("hex");
  const pool = new Pool({ connectionString, options: "-c search_path=" + schema });
  async function checkTarget() {
    const { rows } = await pool.query("SELECT current_database() AS db");
    if (rows[0].db !== "coachingflow_test") throw Error("Incorrect test database");
  }

  await checkTarget();
  await pool.query("CREATE SCHEMA " + schema);
  t.after(async () => {
    try {
      await checkTarget();
      await pool.query("DROP SCHEMA " + schema + " CASCADE");
    } finally {
      await pool.end();
    }
  });
  const applied = await migrate(pool);
  const server = createApp(pool, authConfig({})).listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error("Test API did not start");
  const base = `http://127.0.0.1:${addr.port}/api/v1`;
  const api = async (path: string, data?: unknown, cookies = "", origin = "http://127.0.0.1:3000") =>
    fetch(base + path, {
      method: data === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", cookie: cookies, origin, "X-CoachingFlow": "1" },
      body: JSON.stringify(data),
    });
  const { scope } = JSON.parse(readFileSync(new URL("../../../acceptance/demo-cases.json",import.meta.url),"utf8"));
  const password = randomBytes(20).toString("hex");
  const owner = (email: string, centerName: string) => ({email, name: "Test owner", centerName, password});
  const a = owner("a@example.test", scope.centerA);
  const b = owner("b@example.test", scope.centerB);
  return { pool, api, base, applied, a, b, password };
}
