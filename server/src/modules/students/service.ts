import type { PoolClient } from "pg";
import type { z } from "zod";
import { HttpError } from "../../http.js";
import type { Access } from "../auth/session.service.js";
import type { search, student } from "./input.js";

const fields = `id,code,name,archived_at AS "archivedAt",user_id IS NOT NULL AS linked`;
const missing = () => new HttpError(404, "Student not found.");

export async function directory(db: PoolClient, member: Access, query: z.infer<typeof search>) {
  const { page, limit, q, status } = query;
  const { rows } = await db.query(
    `WITH matches AS (
       SELECT ${fields} FROM students
       WHERE center_id=$1 AND (archived_at IS NOT NULL)=$2
         AND (strpos(lower(name),lower($3))>0 OR strpos(code,upper($3))>0)
     )
     SELECT count(*)::int AS total,
       COALESCE((SELECT json_agg(p ORDER BY p.name,p.id) FROM
         (SELECT * FROM matches ORDER BY name,id LIMIT $4 OFFSET $5) p),'[]') AS students
     FROM matches`, [member.centerId, status === "archived", q, limit, (page-1)*limit]);
  return { ...rows[0], page, limit };
}

export async function detail(db: PoolClient, member: Access, id: string | null) {
  const { rows } = await db.query(
    `SELECT ${fields} FROM students WHERE center_id=$1 AND ($2::uuid IS NULL OR id=$2)
     AND ($3::boolean OR (user_id=$4 AND archived_at IS NULL))`,
    [member.centerId, id, member.role === "owner", member.userId]);
  if (!rows.length) throw missing();
  return rows[0];
}

export async function save(db: PoolClient, member: Access, input: z.infer<typeof student>, id?: string) {
  const values = [member.centerId, input.code, input.name];
  try {
    const { rows } = id
      ? await db.query(`UPDATE students SET code=$2,name=$3
          WHERE center_id=$1 AND id=$4 AND archived_at IS NULL RETURNING ${fields}`, [...values, id])
      : await db.query(`INSERT INTO students(center_id,code,name) VALUES ($1,$2,$3)
          RETURNING ${fields}`, values);
    if (!rows.length) throw missing();
    return rows[0];
  } catch (error) {
    if ((error as {code?: string}).code === "23505") {
      throw new HttpError(409, "This student code is already in use in your center.");
    }
    throw error;
  }
}

export async function archive(db: PoolClient, member: Access, id: string) {
  const { rows } = await db.query(
    `UPDATE students SET archived_at=now() WHERE center_id=$1 AND id=$2 AND archived_at IS NULL
     RETURNING ${fields}`, [member.centerId, id]);
  if (!rows.length) throw missing();
  await db.query(
    `UPDATE enrollments SET withdrawn_at=clock_timestamp()
     WHERE center_id=$1 AND student_id=$2 AND withdrawn_at IS NULL`, [member.centerId,id]);
  return rows[0];
}
