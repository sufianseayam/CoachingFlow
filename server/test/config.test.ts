import assert from "node:assert/strict";
import test from "node:test";
import { readConfig } from "../src/config/env.js";

test("the API has a local default and accepts an alternate port", () => {
  assert.equal(readConfig({}).API_PORT, 4000);
  assert.equal(readConfig({ API_PORT: "4100" }).API_PORT, 4100);
});

test("out-of-range ports and non-PostgreSQL URLs fail without leaking values", () => {
  assert.throws(() => readConfig({ API_PORT: "65536" }), /API_PORT/);
  assert.throws(() => readConfig({ DATABASE_URL: "https://example.invalid" }), {
    message: "Invalid configuration for DATABASE_URL",
  });
});
