import argon2 from "argon2";
import type { Pool, PoolClient } from "pg";
import { transaction } from "../../db/transaction.js";
import { HttpError } from "../../http.js";
import { digest, forbidden, newToken, unauthorized, type Identity } from "./tokens.js";

export async function startSession(db: PoolClient, userId: string, centerId: string) {
  const token = newToken();
  const { rows } = await db.query(
    `INSERT INTO refresh_sessions (user_id,center_id,token_hash,expires_at)
     VALUES ($1,$2,$3,now()+interval '7 days') RETURNING id,expires_at`,
    [userId, centerId, digest(token)]);
  return { token, userId, sessionId: rows[0].id as string, expires: rows[0].expires_at as Date };
}

export async function login(pool: Pool, email: string, password: string) {
  const { rows: [user] } = await pool.query("SELECT id,password_hash FROM users WHERE email=$1", [email]);
  if (!user || !await argon2.verify(user.password_hash, password)) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  return transaction(pool, async db => {
    const { rows: [membership] } = await db.query(
      `SELECT center_id FROM memberships WHERE user_id=$1 AND revoked_at IS NULL
       ORDER BY joined_at,center_id LIMIT 1 FOR SHARE`, [user.id]);
    if (!membership) throw forbidden();
    return startSession(db, user.id, membership.center_id);
  });
}

export async function refresh(pool: Pool, previous?: string) {
  if (!previous) throw unauthorized();
  const token = newToken();
  // A concurrent retry waits, then rechecks the old hash against the updated row.
  const { rows: [session] } = await pool.query(
    `UPDATE refresh_sessions s SET token_hash=$2
     FROM memberships m
     WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
       AND (m.center_id,m.user_id)=(s.center_id,s.user_id) AND m.revoked_at IS NULL
     RETURNING s.id,s.user_id,s.expires_at`, [digest(previous), digest(token)]);
  if (!session) throw unauthorized();
  return { token, userId: session.user_id, sessionId: session.id, expires: session.expires_at };
}

export async function logout(pool: Pool, token?: string) {
  if (token) await pool.query(
    "UPDATE refresh_sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL",
    [digest(token)]);
}

export type Access = { userId: string; centerId: string; role: "owner" | "teacher" | "student" };

export async function access(db: PoolClient, identity: Identity): Promise<Access> {
  const { rows: [session] } = await db.query(
    `SELECT s.center_id,m.role,m.revoked_at
     FROM refresh_sessions s JOIN memberships m USING(center_id,user_id)
     WHERE s.id=$1 AND s.user_id=$2 AND s.revoked_at IS NULL AND s.expires_at>now()
     FOR SHARE OF s,m`, [identity.sid, identity.sub]);
  if (!session) throw unauthorized();
  if (session.revoked_at) throw forbidden();
  return { userId: identity.sub, centerId: session.center_id, role: session.role };
}

export function requireOwner(member: Access, center: string) {
  if (member.role !== "owner" || center !== member.centerId) throw forbidden();
}

export async function currentUser(pool: Pool, identity: Identity) {
  return transaction(pool, async db => {
    const member = await access(db, identity);
    const { rows: [user] } = await db.query("SELECT id,name,email FROM users WHERE id=$1", [identity.sub]);
    const { rows: centers } = await db.query(
      `SELECT c.id,c.name,m.role FROM memberships m JOIN coaching_centers c ON c.id=m.center_id
       WHERE m.user_id=$1 AND m.revoked_at IS NULL ORDER BY c.name,c.id`, [identity.sub]);
    return { user, centers, centerId: member.centerId };
  });
}

export async function selectCenter(pool: Pool, identity: Identity, centerId: string) {
  await transaction(pool, async db => {
    // Serialize switches on this session before acquiring the shared membership lock.
    await db.query("SELECT id FROM refresh_sessions WHERE id=$1 AND user_id=$2 FOR UPDATE",
      [identity.sid, identity.sub]);
    await access(db, identity);
    const { rowCount } = await db.query(
      `SELECT 1 FROM memberships WHERE user_id=$1 AND center_id=$2 AND revoked_at IS NULL FOR SHARE`,
      [identity.sub, centerId]);
    if (!rowCount) throw forbidden();
    await db.query("UPDATE refresh_sessions SET center_id=$1 WHERE id=$2", [centerId, identity.sid]);
  });
}
