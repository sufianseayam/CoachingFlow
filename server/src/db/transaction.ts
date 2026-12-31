import type { Pool, PoolClient } from "pg";

export async function transaction<T>(pool: Pool, work: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  let discard = false;
  try {
    // Enrollment counts must see commits made while waiting for a batch lock.
    await db.query("BEGIN ISOLATION LEVEL READ COMMITTED");
    const result = await work(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await db.query("ROLLBACK");
    } catch {
      discard = true;
    }
    throw error;
  } finally {
    db.release(discard);
  }
}
