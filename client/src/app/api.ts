import { z } from "zod";

export class RequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Options = { centerId?: string; method?: "PATCH" | "DELETE" };

export async function request<T>(path: string, schema: z.ZodType<T>, data?: unknown, options: Options = {}): Promise<T> {
  const response = await fetch("/api/v1" + path, {
    method: options.method ?? (data === undefined ? "GET" : "POST"),
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CoachingFlow": "1",
      ...(options.centerId && {"X-Center-Id":options.centerId}) },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = z.object({ error: z.string() }).safeParse(body);
    throw new RequestError(response.status, failure.success ? failure.data.error : "Please try again.");
  }
  return schema.parse(body);
}

export function message(error: unknown) {
  return error instanceof RequestError ? error.message : "Could not reach CoachingFlow. Please retry.";
}

export const ok = z.object({ ok: z.literal(true) });
let refreshing: Promise<unknown> | undefined;

// Multiple components can discover an expired access cookie at the same time.
// Share one refresh so they do not race to rotate the same credential.
export async function authorized<T>(path: string, schema: z.ZodType<T>, data?: unknown, options?: Options) {
  try {
    return await request(path, schema, data, options);
  } catch (error) {
    if (!(error instanceof RequestError) || error.status !== 401) throw error;
    refreshing ??= request("/auth/refresh", ok, {}).finally(() => { refreshing = undefined; });
    await refreshing;
    return request(path, schema, data, options);
  }
}
