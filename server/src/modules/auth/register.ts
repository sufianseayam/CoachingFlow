import argon2 from "argon2";
import type { Pool } from "pg";
import type { z } from "zod";
import { transaction } from "../../db/transaction.js";
import { HttpError } from "../../http.js";
import type { registration } from "./input.js";

export async function register(pool: Pool, input: z.infer<typeof registration>) {
  const hash = await argon2.hash(input.password, { type: argon2.argon2id });
  return transaction(pool, async db => {
    const account = await db.query(
      `INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3)
       ON CONFLICT (email) DO NOTHING RETURNING id`, [input.name, input.email, hash]);
    if (!account.rowCount) throw new HttpError(409, "This email already has an account.");
    const center = await db.query("INSERT INTO coaching_centers(name) VALUES ($1) RETURNING id", [input.centerName]);
    const centerId: string = center.rows[0].id;
    const userId: string = account.rows[0].id;
    await db.query("INSERT INTO memberships(center_id,user_id,role) VALUES ($1,$2,'owner')", [centerId, userId]);
    return { userId, centerId };
  });
}
