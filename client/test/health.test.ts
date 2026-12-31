import assert from "node:assert/strict";
import test from "node:test";
import { checkHealth } from "../src/app/health";

test("the browser requests a fresh same-origin health result", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ database: "connected" }),
  );
  assert.equal(await checkHealth(new AbortController().signal), "connected");
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/v1/health");
  assert.equal(options?.cache, "no-store");
});

test("an unavailable database is distinct from a failed API request", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ database: "unavailable" }, { status: 503 }),
  );
  const { signal } = new AbortController();
  assert.equal(await checkHealth(signal), "unavailable");
  request.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.equal(await checkHealth(signal), "unreachable");
});

test("malformed or contradictory replies cannot indicate success", async (t) => {
  const request = t.mock.method(globalThis, "fetch");
  for (const response of [
    new Response(""),
    Response.json({ database: "connected", extra: true }),
    Response.json({ database: "connected" }, { status: 503 }),
    Response.json({ database: "unavailable" }, { status: 200 }),
  ]) {
    request.mock.mockImplementation(async () => response);
    assert.equal(await checkHealth(new AbortController().signal), "unreachable");
  }
});
