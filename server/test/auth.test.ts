import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { authConfig, signAccess, verifyAccess } from "../src/modules/auth/tokens.js";
import { randomUUID } from "node:crypto";
import { invitation, registration } from "../src/modules/auth/input.js";

test("production requires HTTPS and a signing key", () => {
  const prod = { NODE_ENV: "production", WEB_ORIGIN: "https://app.example.test" };
  assert.throws(() => authConfig(prod));
  const config = { ...prod, JWT_SECRET: randomBytes(32).toString("hex") };
  assert.equal(authConfig(config).secure, true);
  assert.throws(() => authConfig({ ...config, WEB_ORIGIN: "http://app.example.test" }));
});

test("access JWT is short-lived, signed and bound to its session", async () => {
  const config = authConfig({});
  const uid = randomUUID(), sid = randomUUID();
  const jwt = await signAccess(config, uid, sid);
  const claims = await verifyAccess(config, jwt);
  assert.equal(claims.sub,uid);
  assert.equal(claims.sid,sid);
  assert.ok(claims.exp <= Date.now()/1000 + 600);
  await assert.rejects(verifyAccess(authConfig({}), jwt));
  await assert.rejects(verifyAccess(config));
});

test("registration normalizes email and rejects weak or unexpected inputs", () => {
  const data = { email: " A@Example.test ", name: " A ", centerName: "Padma", password: randomBytes(16).toString("hex") };
  assert.equal(registration.parse(data).email, "a@example.test");
  assert.equal(registration.safeParse({...data, password:"short"}).success, false);
  assert.equal(registration.safeParse({...data, role:"owner"}).success, false);
  assert.equal(invitation.safeParse({email:data.email,role:"owner"}).success, false);
});
