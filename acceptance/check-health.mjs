// Local smoke test for CF-02. Requires a running Express API and Next.js app.
// node acceptance/check-health.mjs [--unavailable]
import { argv, env } from "node:process"

const args = argv.slice(2)
if (args.length > 1 || (args.length === 1 && args[0] !== "--unavailable")) {
  throw new Error("Usage: node acceptance/check-health.mjs [--unavailable]")
}

const down = args.includes("--unavailable")
const expectedStatus = down ? 503 : 200
const expectedValue = down ? "unavailable" : "connected"
const endpoints = [
  ["Express", env.CF_API_ORIGIN || "http://127.0.0.1:4000"],
  ["Next.js proxy", env.CF_WEB_ORIGIN || "http://127.0.0.1:3000"]
]

for (const [name, origin] of endpoints) {
  try {
    const url = new URL(origin)
    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        url.protocol !== "http:" || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) {
      throw new Error("Use a local HTTP origin with no path or credentials")
    }
    url.pathname = "/api/v1/health"
    const response = await fetch(url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: { Accept: "application/json" }
    })
    if (response.status !== expectedStatus) {
      throw new Error(`expected HTTP ${expectedStatus}, received ${response.status}`)
    }
    if (!/^application\/json\b/i.test(response.headers.get("content-type") || "")) {
      throw new Error("expected a JSON response")
    }
    const body = await response.json()
    if (body?.database !== expectedValue || Object.keys(body).length !== 1) {
      throw new Error(`expected only the database field with value "${expectedValue}"`)
    }
    console.log(`PASS  ${name}  ${response.status}  ${body.database}`)
  } catch (error) {
    console.error(`FAIL  ${name}  ${error.message}`)
    process.exitCode = 1
  }
}
