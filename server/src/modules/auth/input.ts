import { z } from "zod";

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const password = z.string().min(12).max(128);
export const name = z.string().trim().min(1).max(100);
export const registration = z.strictObject({ name, centerName: name, email, password });

export const credentials = z.strictObject({ email, password });
export const selection = z.strictObject({ centerId: z.uuid() });
export const invitation = z.strictObject({ email, role: z.literal("teacher") });
export const acceptance = z.strictObject({
  name, email, password, token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
