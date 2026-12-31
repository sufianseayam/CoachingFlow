import assert from "node:assert/strict";
import test from "node:test";
import { migrate } from "../../src/db/migrate.js";
import { fixture } from "./support.js";

test("ordered migrations, independent owners, duplicate protection and full rollback", async t => {
  const { pool, api, applied, a, b } = await fixture(t);
  assert.deepEqual(applied, ["001_accounts.sql", "002_students.sql", "003_batches.sql"]);
  assert.deepEqual(await migrate(pool), []);
  const register = (data: unknown) => api("/auth/register", data);
  assert.equal((await register({ ...a, role: "teacher" })).status, 400);
  assert.equal((await register({ ...a, email: " A@EXAMPLE.TEST " })).status, 201);
  assert.equal((await register(a)).status, 409);
  assert.equal((await register(b)).status, 201);

  // Fail on the last insert, after both the user and center have been created.
  await pool.query("ALTER TABLE memberships ADD CONSTRAINT forced_failure CHECK (false) NOT VALID");
  assert.equal((await register({ ...b, email: "rollback@example.test" })).status, 500);
  const result = await pool.query(`SELECT
     (SELECT count(*)::int FROM users) AS users,
     (SELECT count(*)::int FROM coaching_centers) AS centers,
     (SELECT count(*)::int FROM memberships) AS memberships`);
  assert.deepEqual(result.rows[0], { users: 2, centers: 2, memberships: 2 });
  const owners = await pool.query(`SELECT u.email,c.name FROM memberships m
    JOIN users u ON u.id=m.user_id JOIN coaching_centers c ON c.id=m.center_id
    WHERE m.role='owner' AND u.password_hash LIKE '$argon2id$%' ORDER BY u.email`);
  assert.deepEqual(owners.rows, [{email:a.email,name:a.centerName},{email:b.email,name:b.centerName}]);
});
