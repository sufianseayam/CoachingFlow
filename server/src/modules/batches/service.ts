import type { PoolClient } from "pg";
import type { z } from "zod";
import { HttpError } from "../../http.js";
import type { Access } from "../auth/session.service.js";
import type { batch } from "./input.js";

const missing = () => new HttpError(404, "Batch not found.");

export async function create(db: PoolClient, member: Access, data: z.infer<typeof batch>) {
  const subject = await db.query(
    `INSERT INTO subjects(center_id,name) VALUES ($1,$2)
     ON CONFLICT (center_id,lower(name)) DO UPDATE SET name=subjects.name RETURNING id`,
    [member.centerId, data.subject]);
  const result = await db.query(
    `INSERT INTO batches(center_id,subject_id,name,capacity,monthly_fee) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT DO NOTHING RETURNING id`,
    [member.centerId, subject.rows[0].id, data.name, data.capacity, data.monthlyFee]);
  if (!result.rowCount) throw new HttpError(409, "This batch name is already in use.");
  return result.rows[0];
}

// Only owners need the fee. An active teacher must also have this specific assignment.
export async function list(db: PoolClient, member: Access, id?: string) {
  const { rows } = await db.query(
    `SELECT b.id,b.name,s.name AS subject,b.capacity,
            CASE WHEN $2 THEN b.monthly_fee END AS "monthlyFee",
            (SELECT count(*)::int FROM enrollments e
             WHERE e.center_id=b.center_id AND e.batch_id=b.id AND e.withdrawn_at IS NULL) AS enrolled
     FROM batches b JOIN subjects s ON s.center_id=b.center_id AND s.id=b.subject_id
     WHERE b.center_id=$1 AND ($4::uuid IS NULL OR b.id=$4)
       AND ($2 OR EXISTS (SELECT 1 FROM batch_teachers bt
          WHERE bt.center_id=b.center_id AND bt.batch_id=b.id AND bt.teacher_id=$3))
     ORDER BY b.name,b.id`, [member.centerId, member.role==="owner", member.userId, id ?? null]);
  return rows;
}

export async function roster(db: PoolClient, member: Access, id: string) {
  if (member.role === "teacher") {
    const assigned = await db.query(
      `SELECT 1 FROM batch_teachers WHERE center_id=$1 AND batch_id=$2 AND teacher_id=$3 FOR SHARE`,
      [member.centerId,id,member.userId]);
    if (!assigned.rowCount) throw missing();
  }
  const [batch] = await list(db, member, id);
  if (!batch) throw missing();
  const values = [member.centerId,id];
  const teachers = await db.query(
    `SELECT u.id,u.name FROM batch_teachers bt
     JOIN memberships m ON m.center_id=bt.center_id AND m.user_id=bt.teacher_id
     JOIN users u ON u.id=m.user_id WHERE bt.center_id=$1 AND bt.batch_id=$2
       AND m.role='teacher' AND m.revoked_at IS NULL ORDER BY u.name,u.id`, values);
  const students = await db.query(
    `SELECT e.id AS "enrollmentId",s.id,s.code,s.name,e.enrolled_at AS "enrolledAt"
     FROM enrollments e JOIN students s ON s.center_id=e.center_id AND s.id=e.student_id
     WHERE e.center_id=$1 AND e.batch_id=$2 AND e.withdrawn_at IS NULL
     ORDER BY s.name,s.id`, values);
  return { ...batch, enrolled: students.rows.length, teachers:teachers.rows, students:students.rows };
}

export async function assign(db: PoolClient, member: Access, id: string, teacherId: string) {
  const result = await db.query(
    `INSERT INTO batch_teachers(center_id,batch_id,teacher_id)
     SELECT b.center_id,b.id,m.user_id FROM batches b
     JOIN memberships m ON m.center_id=b.center_id
     WHERE b.center_id=$1 AND b.id=$2 AND m.user_id=$3 AND m.role='teacher'
       AND m.revoked_at IS NULL FOR SHARE OF m
     ON CONFLICT DO NOTHING`, [member.centerId,id,teacherId]);
  if (!result.rowCount) throw new HttpError(409, "Batch or teacher unavailable, or already assigned.");
  return { ok:true };
}

export async function unassign(db: PoolClient, member: Access, id: string, teacherId: string) {
  const result = await db.query(
    "DELETE FROM batch_teachers WHERE center_id=$1 AND batch_id=$2 AND teacher_id=$3",
    [member.centerId,id,teacherId]);
  if (!result.rowCount) throw new HttpError(404,"Assignment not found.");
  return { ok:true };
}

export async function enroll(db: PoolClient, member: Access, id: string, studentId: string) {
  const values = [member.centerId, id, studentId];
  // Count in a separate statement AFTER obtaining the lock. At READ COMMITTED
  // a waiting enrollment then sees the previous transaction's committed seat.
  const { rows: [batch] } = await db.query(
    "SELECT capacity FROM batches WHERE center_id=$1 AND id=$2 FOR UPDATE", values.slice(0,2));
  if (!batch) throw missing();
  const student = await db.query(
    "SELECT 1 FROM students WHERE center_id=$1 AND id=$2 AND archived_at IS NULL FOR SHARE",
    [member.centerId,studentId]);
  if (!student.rowCount) throw new HttpError(404,"Active student not found.");
  const { rows: [seats] } = await db.query(
    `SELECT count(*)::int AS taken, bool_or(student_id=$3) AS duplicate
     FROM enrollments WHERE center_id=$1 AND batch_id=$2 AND withdrawn_at IS NULL`, values);
  if (seats.duplicate) throw new HttpError(409, "Student is already enrolled in this batch.");
  if (seats.taken >= batch.capacity) throw new HttpError(409, "This batch is full.");
  const result = await db.query(
    `INSERT INTO enrollments(center_id,batch_id,student_id) VALUES ($1,$2,$3)
     ON CONFLICT DO NOTHING RETURNING id`, values);
  if (!result.rowCount) throw new HttpError(409, "Student is already enrolled in this batch.");
  return result.rows[0];
}

export async function withdraw(db: PoolClient, member: Access, id: string, enrollmentId: string) {
  const result = await db.query(
    `UPDATE enrollments SET withdrawn_at=clock_timestamp()
     WHERE center_id=$1 AND batch_id=$2 AND id=$3 AND withdrawn_at IS NULL`,
    [member.centerId,id,enrollmentId]);
  if (!result.rowCount) throw new HttpError(404, "Active enrollment not found.");
  return { ok:true };
}
