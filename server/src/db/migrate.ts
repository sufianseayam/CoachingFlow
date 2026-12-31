import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Pool } from "pg";
import { transaction } from "./transaction.js";

const directory = new URL("../../migrations/", import.meta.url);

export async function migrate(pool: Pool) {
  const files = (await readdir(directory)).filter(name => /^\d{3}_[\w-]+\.sql$/.test(name)).sort();
  if (!files.length) throw new Error("Missing migration files");
  return transaction(pool, async db => {
    // Serialize simultaneous starts. PostgreSQL releases this lock at transaction end.
    await db.query("SELECT pg_advisory_xact_lock(872410)");
    await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const applied: string[] = [];
    for (const name of files) {
      const sql = await readFile(new URL(name, directory), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      const { rows } = await db.query("SELECT checksum FROM schema_migrations WHERE filename=$1", [name]);
      if (rows.length) {
        if (rows[0].checksum !== checksum) throw new Error("Applied migration changed: " + name);
        continue;
      }
      await db.query(sql);
      await db.query("INSERT INTO schema_migrations(filename, checksum) VALUES ($1,$2)", [name, checksum]);
      applied.push(name);
    }
    return applied;
  });
}
