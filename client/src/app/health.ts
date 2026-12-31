import { z } from "zod";

const health = z.strictObject({
  database: z.enum(["connected", "unavailable"]),
});

export type Health = z.infer<typeof health>["database"] | "unreachable";

export async function checkHealth(signal: AbortSignal): Promise<Health> {
  try {
    const response = await fetch("/api/v1/health", {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
    });
    const { database } = health.parse(await response.json());
    if (response.status === 200 && database === "connected") return database;
    if (response.status === 503 && database === "unavailable") return database;
  } catch {
    // The API may be offline, timed out or returning a non-JSON error page.
  }
  return "unreachable";
}
