import { z } from "zod";
import { name } from "../auth/input.js";

export const batch = z.strictObject({
  name, subject: name,
  capacity: z.number().int().positive().max(2147483647),
  monthlyFee: z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
});
export const assignment = z.strictObject({ teacherId:z.uuid() });
export const enrollment = z.strictObject({ studentId:z.uuid() });
