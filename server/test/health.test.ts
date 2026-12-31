import assert from "node:assert/strict";
import { once } from "node:events";
import test, { type TestContext } from "node:test";
import { Pool } from "pg";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db/pool.js";

async function serve(t: TestContext, pool: Pool | undefined) {
  const server = createApp(pool).listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await pool?.end();
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return `http://127.0.0.1:${address.port}/api/v1/health`;
}

async function expectHealth(url: string, expected: "connected" | "unavailable") {
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  assert.equal(response.status, expected === "connected" ? 200 : 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  assert.deepEqual(await response.json(), { database: expected });
}

test("a missing URL never connects using machine defaults", async (t) => {
  await expectHealth(await serve(t, createPool()), "unavailable");
});

test("each request probes PostgreSQL and recovery needs no restart", async (t) => {
  const pool = new Pool();
  const queries: string[] = [];
  t.mock.method(pool, "query", async (text: string) => {
    queries.push(text);
    if (queries.length === 1) throw new Error("private connection details");
    return { rows: [{ "?column?": 1 }] };
  });
  const url = await serve(t, pool);
  await expectHealth(url, "unavailable");
  await expectHealth(url, "connected");
  assert.deepEqual(queries, ["SELECT 1", "SELECT 1"]);
});
