import argon2 from "argon2";
import type { Pool } from "pg";
import type { z } from "zod";
import { transaction } from "../../db/transaction.js";
import { HttpError } from "../../http.js";
import type { acceptance, invitation } from "./input.js";
import { access, requireOwner, startSession } from "./session.service.js";
import { digest, newToken, type Identity } from "./tokens.js";

export async function members(pool: Pool, identity: Identity, centerId: string) {
  return transaction(pool, async db => {
    const owner = await access(db, identity);
    requireOwner(owner, centerId);
    const { rows } = await db.query(
      `SELECT u.id,u.name,u.email,m.role FROM memberships m JOIN users u ON u.id=m.user_id
       WHERE m.center_id=$1 AND m.revoked_at IS NULL AND m.role <> 'student' ORDER BY m.joined_at,u.id`, [owner.centerId]);
    return rows;
  });
}

export async function invite(pool: Pool, identity: Identity, centerId: string, input: z.infer<typeof invitation>) {
  return transaction(pool, async db => {
    const owner = await access(db, identity);
    requireOwner(owner, centerId);
    const existing = await db.query(
      `SELECT 1 FROM memberships m JOIN users u ON u.id=m.user_id
       WHERE m.center_id=$1 AND u.email=$2`, [owner.centerId, input.email]);
    if (existing.rowCount) throw new HttpError(409, "This account already has a membership.");
    const studentId = input.role === "student" ? input.studentId : null;
    if (studentId) {
      const target = await db.query(
        `SELECT 1 FROM students WHERE center_id=$1 AND id=$2
         AND user_id IS NULL AND archived_at IS NULL FOR UPDATE`, [centerId, studentId]);
      if (!target.rowCount) throw new HttpError(404, "Unlinked student not found.");
      await db.query(
        `UPDATE invitations SET superseded_at=now() WHERE center_id=$1 AND student_id=$2
         AND accepted_at IS NULL AND superseded_at IS NULL`, [centerId, studentId]);
    }
    const token = newToken();
    const { rows } = await db.query(
      `INSERT INTO invitations(center_id,invited_by,email,role,token_hash,student_id,expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,now()+interval '48 hours') RETURNING expires_at`,
      [owner.centerId, owner.userId, input.email, input.role, digest(token), studentId]);
    return { token, expiresAt: rows[0].expires_at };
  });
}

const invalid = () => new HttpError(410, "This invitation is unavailable. Check the email or request a new link.");

export async function accept(pool: Pool, input: z.infer<typeof acceptance>) {
  // Verify existing accounts instead of overwriting their credentials or profile.
  const hash = digest(input.token);
  const { rows: [candidate] } = await pool.query(
    `SELECT u.id,u.password_hash,i.student_id,i.center_id FROM invitations i LEFT JOIN users u ON u.email=i.email
     WHERE i.token_hash=$1 AND i.email=$2 AND i.accepted_at IS NULL AND i.superseded_at IS NULL AND i.expires_at>now()`,
    [hash, input.email]);
  if (!candidate) throw invalid();
  if (candidate.id && !await argon2.verify(candidate.password_hash, input.password)) {
    throw new HttpError(401, "Use your existing account password.");
  }
  const passwordHash = candidate.id ? null : await argon2.hash(input.password, { type: argon2.argon2id });
  return transaction(pool, async db => {
    if (candidate.student_id) {
      // Take the same lock order as issuing a replacement invitation.
      const target = await db.query(
        `SELECT 1 FROM students WHERE center_id=$1 AND id=$2
         AND user_id IS NULL AND archived_at IS NULL FOR UPDATE`, [candidate.center_id, candidate.student_id]);
      if (!target.rowCount) throw invalid();
    }
    const { rows: [invite] } = await db.query(
      `UPDATE invitations i SET accepted_at=now()
       FROM memberships m WHERE i.token_hash=$1 AND i.email=$2
         AND i.accepted_at IS NULL AND i.superseded_at IS NULL AND i.expires_at>now()
         AND m.center_id=i.center_id AND m.user_id=i.invited_by AND m.role='owner' AND m.revoked_at IS NULL
       RETURNING i.center_id,i.role,i.student_id`, [hash, input.email]);
    if (!invite) throw invalid();
    let userId = candidate.id;
    if (!userId) {
      const { rows: [user] } = await db.query(
        `INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3)
         ON CONFLICT(email) DO NOTHING RETURNING id`, [input.name, input.email, passwordHash]);
      if (!user) throw new HttpError(409, "An account exists. Retry with its password.");
      userId = user.id;
    }
    const { rowCount } = await db.query(
      `INSERT INTO memberships(center_id,user_id,role) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
      [invite.center_id, userId, invite.role]);
    if (!rowCount) throw invalid();
    if (invite.role === "student") {
      const linked = await db.query(
        `UPDATE students SET user_id=$3 WHERE center_id=$1 AND id=$2 AND user_id IS NULL
         AND archived_at IS NULL`, [invite.center_id, invite.student_id, userId]);
      if (!linked.rowCount) throw invalid();
    }
    return startSession(db, userId, invite.center_id);
  });
}
