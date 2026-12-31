import { z } from "zod";

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const password = z.string().min(12).max(128);
export const name = z.string().trim().min(1).max(100);
export const registration = z.strictObject({ name, centerName: name, email, password });
