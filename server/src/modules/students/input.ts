import { z } from "zod";
import { name } from "../auth/input.js";

export const student = z.strictObject({
  name,
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,32}$/),
});
export const search = z.strictObject({
  q: z.string().trim().max(100).default(""),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(["active","archived"]).default("active"),
});
