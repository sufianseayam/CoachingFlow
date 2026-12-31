import assert from "node:assert/strict";
import test from "node:test";
import { authorized, ok, RequestError } from "../src/app/api";

test("simultaneous expired requests share one refresh and retry once each", async t => {
  let refreshed = false;
  let refreshes = 0;
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(init.cache, "no-store");
    assert.equal(new Headers(init.headers).get("X-CoachingFlow"), "1");
    if (url === "/api/v1/auth/refresh") {
      assert.equal(init.method, "POST");
      refreshes++;
      refreshed = true;
      return Response.json({ok:true});
    }
    calls.push(url);
    return refreshed ? Response.json({ok:true}) : Response.json({}, {status:401});
  });
  await Promise.all([authorized("/auth/me", ok), authorized("/auth/me", ok)]);
  assert.equal(refreshes, 1);
  assert.deepEqual(calls, Array(4).fill("/api/v1/auth/me"));
});

test("forbidden actions are never retried and expired refresh credentials stop the retry", async t => {
  let code = 403;
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({}, {status:code}));
  await assert.rejects(authorized("/auth/select-center", ok, {}), RequestError);
  assert.equal(fetch.mock.callCount(),1);
  code = 401;
  await assert.rejects(authorized("/auth/me", ok), RequestError);
  assert.equal(fetch.mock.callCount(),3);
});
