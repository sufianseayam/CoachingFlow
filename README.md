# CoachingFlow AI · Start here

**Run 3 is complete.** [Register an owner](http://127.0.0.1:3000/register),
[sign in](http://127.0.0.1:3000/login) or [check PostgreSQL](http://127.0.0.1:3000).
See [Application setup](#application-setup), [Try two centers](#try-two-centers) and [Build a roster](#build-a-roster).

## Your first chat

1. Open this extracted folder in Codex on your Mac. Choose local work so the agent can use your development environment. If you have already written code, merge the instructions into your existing project without overwriting files.
2. Send the prompt below. Codex should build and check the connection before adding authentication.
3. Open the local URL it reports. The first page should say “Database connected.” If a database login is needed, set the connection string in the ignored local environment file. Keep the password out of chat.

```text
/goal Read AGENTS.md, CoachingFlow-Codex-Plan.md and PROGRESS.md. Implement Run 1 only, CF-01 and CF-02. Inspect my Mac setup, scaffold the apps and connect real local PostgreSQL. Run the checks, fix failures, update PROGRESS.md and give me the local URL and test results. Leave the changes for review. Stop before authentication.
```

## After each run

- Review the changes. In a Git repository use `/review` and choose **Review uncommitted changes**. Fix confirmed issues, then commit the reviewed work before the next run.
- Open [the implementation plan](CoachingFlow-Codex-Plan.md) and paste the next numbered prompt. There are eight runs and fourteen milestones. The last section also includes prompts for recovery, review fixes and a longer autonomous run.
- Keep the [progress log](PROGRESS.md) current so you can switch chats. [AGENTS.md](AGENTS.md) contains the project conventions.

## Included checks

- [check-health.mjs](acceptance/check-health.mjs) checks the direct API and the Next.js proxy after the first run. It needs Node with built-in fetch and two running services.
- [demo-cases.json](acceptance/demo-cases.json) supplies test examples for access control, seats, attendance, grades, payments and language consistency. The amounts use integer poisha. Codex will turn the examples into application tests.

## Application setup

### Local workspace

Use Node.js 22.13+ and npm. Run commands in the folder containing this README.
The root lockfile covers both workspaces. The development servers bind to loopback.

1. Run `npm ci` on a fresh checkout.
2. For a new setup, create two local PostgreSQL databases, for example
   `coachingflow_dev` and `coachingflow_test`. Use `cp -n server/.env.example server/.env`
   and edit the ignored file with the corresponding connection strings.
   `DATABASE_URL` is for development. Reserve `TEST_DATABASE_URL` for the separate
   test database. The integration suite expects a loopback URL with database name
   `coachingflow_test` and a role that can create schemas in that database.
3. Run `npm run db:migrate` against the development database before using accounts.
   Run `npm run dev`. Open [System status](http://127.0.0.1:3000) and select
   **Retry** to run a fresh query. The last check time uses Asia/Dhaka.
4. From a second terminal in the project root, run `node acceptance/check-health.mjs`.
   Expect two passes for HTTP 200 and `{"database":"connected"}`.

**Returning to the original Mac workspace** · The databases and `server/.env`
are already configured. This checkout uses a separate PostgreSQL 17 cluster on
loopback port 5433. If it is down after a reboot, run the following from the
project root before starting the app.

```sh
/opt/homebrew/opt/postgresql@17/bin/pg_ctl -D "$PWD/.local/postgres" -l "$PWD/.local/postgres.log" start
```

The ignored `.local/` directory contains persistent database files. Keep it
when updating the workspace. The pre-existing service on port 5432 runs separately.

### Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked frontend and backend dependencies |
| `npm run dev` | Start Next.js on [port 3000](http://127.0.0.1:3000) and Express on port 4000. Use Ctrl+C to stop both |
| `npm run lint` | Check both workspaces with ESLint |
| `npm run typecheck` | Generate Next.js types and check strict TypeScript |
| `npm test` | Run fast, service-independent tests |
| `npm run build` | Build the Next.js app and compile the Express server |
| `npm run check` | Run lint, type checks, fast tests and both builds in order |
| `npm run db:migrate` | Apply pending SQL files to the database selected by `DATABASE_URL` |
| `npm run test:db` | Run Express integration tests against isolated schemas in `coachingflow_test` |

Keep connection strings in `server/.env` only. See `server/.env.example` for the
variable names. The client needs no secrets. To change the local ports, set
`API_PORT` in `server/.env`, set the matching `API_ORIGIN` in `client/.env.local`
(see `client/.env.example`). For `PORT=3100 npm run dev`, set `WEB_ORIGIN=http://127.0.0.1:3100` in `server/.env` too.

### Try two centers

1. Open [Register](http://127.0.0.1:3000/register). Create Padma Study Centre
   using a fictional email and a unique password of at least 12 characters. Sign in.
2. Use another browser profile to register Meghna Academy with a different email.
   Each owner sees just their own team in [My centers](http://127.0.0.1:3000/workspace).
3. In Padma, enter a teacher email, create an invite and copy the link. Open it
   in a third, separate browser profile on this Mac. Use the invited email to join.
   Return to Padma and select **Refresh**. The teacher appears only at Padma.
4. Invite the same teacher from Meghna. Join using the existing teacher password.
   The teacher can now switch centers. Signing out ends the session.

Links expire after 48 hours. Copy them privately while visible. They are local
links and no email is sent. The invitation secret is carried in a URL fragment
and submitted to Express in the request body. Keep it out of logs and Git.

### Build a roster

1. Run `npm run db:migrate` after updating an older checkout. Sign in as the
   center owner and open [Students](http://127.0.0.1:3000/dashboard/students).
   Add Rafi with code `ST-001`. Search by name or code to find the record again.
   Each center has its own codes, so another owner can assign `ST-001` to Mira.
2. Optionally create a student invitation from the record. Open the link in a
   separate profile and join using the invited email. **My student record**
   shows only the linked record. Replacing a link invalidates its predecessor.
3. Invite a teacher from [My center](http://127.0.0.1:3000/workspace). Once they
   join, open [Batches](http://127.0.0.1:3000/dashboard/batches) as the owner.
   Create SSC Mathematics A for Mathematics with 30 seats and a monthly fee of 1500.
4. Assign the teacher and enroll Rafi. In the teacher's browser, open **Batches**
   and select the assigned class. The roster shows the student code, name and
   joining date in Dhaka time. Fees and membership changes are owner-only.
5. Withdraw Rafi to free a seat. Re-enrolling adds a new period. Archiving a
   student closes all active periods and keeps the record in **Archived**.
   The development database is separate from test fixtures.

| Route under `/api/v1` | Use |
| --- | --- |
| `GET /students?q=ST-001&page=1&limit=10&status=active` | Search active or archived records as the owner |
| `POST /students`, `PATCH /students/:id` | Supply `name` and `code` |
| `GET /students/:id`, `GET /students/me` | Read a permitted record or the signed-in student's own profile |
| `POST /students/:id/archive` | Archive and close active enrollments atomically |
| `POST /centers/:centerId/invitations` | For a student include `role` set to `student`, `studentId` and `email` |
| `GET /batches`, `POST /batches` | List permitted batches or create one with `name`, `subject`, integer `capacity` and decimal string `monthlyFee` |
| `GET /batches/:id/roster` | Read the joined roster as owner or assigned teacher |
| `POST /batches/:id/teachers`, `DELETE /batches/:id/teachers/:teacherId` | Assign an active teacher by `teacherId` or remove the assignment |
| `POST /batches/:id/enrollments` | Reserve one seat using `studentId` |
| `POST /batches/:id/enrollments/:enrollmentId/withdraw` | Close the specified active enrollment |

### How PostgreSQL protects the last seat

[Enrollment](server/src/modules/batches/service.ts) runs two distinct queries
in one transaction. For example, the first locks the row for this batch.

```sql
SELECT capacity FROM batches WHERE center_id = $1 AND id = $2 FOR UPDATE;
```

The next statement counts rows with `withdrawn_at IS NULL`. At READ COMMITTED,
the count gets a fresh view after the lock has been acquired. If two owners
submit requests at 29/30, the second waits for the first transaction, then sees
30 and gets HTTP 409. Counting before locking would let both see 29.

The [partial unique index](server/migrations/003_batches.sql) has a different
job. It prevents two active rows for the same center, batch and student.
A withdrawn row remains in history and falls outside the index. A student can
also attend another batch because the batch ID is part of the key. Composite
foreign keys require the student and batch to belong to the enrollment's center.

### API and session settings

The default web origin is `http://127.0.0.1:3000`. Use this exact origin for
the local walkthrough. Writes require a matching `Origin` and the custom
`X-CoachingFlow: 1` header. The same-origin browser client sets these automatically.

| Route under `/api/v1` | Purpose |
| --- | --- |
| `POST /auth/register` | Create an owner, center and membership together |
| `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` | Start, rotate or end a session |
| `GET /auth/me`, `POST /auth/select-center` | Read current memberships and select an active one |
| `GET /centers/:centerId/members` | List members of the active center as its owner |
| `POST /centers/:centerId/invitations` | Create a teacher invite as that center's owner |
| `POST /auth/accept-invitation` | Redeem an invitation and start a session |

The API issues a 10-minute access JWT and a rotating refresh credential with a
seven-day session limit. Both cookies are HTTP-only. Local development generates
a signing key at startup when `JWT_SECRET` is absent. After an API restart the
client can refresh using its existing session. Production settings require
an HTTPS `WEB_ORIGIN` and a random server-only `JWT_SECRET` of at least 32 characters.
The API enables Secure cookies in production. Only local environments have been tested.

### How the PostgreSQL queries work

- [Owner registration](server/src/modules/auth/register.ts) uses `ON CONFLICT (email) DO NOTHING RETURNING id`.
  The unique constraint arbitrates concurrent inserts. An empty result means
  another account already owns that email, so Express returns 409. All three
  inserts share one checked-out connection between `BEGIN` and `COMMIT`.
  A failed write triggers `ROLLBACK` before releasing the connection.
- [The schema](server/migrations/001_accounts.sql) uses `PRIMARY KEY (center_id, user_id)`.
  One person can join two centers with different roles, once per center.
  A composite foreign key ensures a session points to a real membership pair.
  Express also checks revocation because a revoked row can still exist.
- [Access checks](server/src/modules/auth/session.service.ts) join the signed
  session identity to the live membership. `FOR SHARE` holds those rows stable
  during a protected transaction. An owner request must match the active center
  before the server queries the team. Changing the URL alone grants no access.
- [Invitation acceptance](server/src/modules/auth/invitation.service.ts) uses
  `UPDATE … WHERE accepted_at IS NULL AND expires_at > now() RETURNING …`.
  PostgreSQL checks the condition again after a concurrent update finishes.
  Only the first successful request receives the center and role. If creating
  the membership fails, rollback also restores the unused invitation. Refresh
  rotation works similarly by replacing the old token hash in one update.

### Health checks

The browser requests `GET /api/v1/health` through a same-origin Next.js rewrite.
Express checks PostgreSQL with `SELECT 1` through a shared `pg.Pool`. A missing
`DATABASE_URL` or a failed query produces HTTP 503 and
`{"database":"unavailable"}`. The API sends `Cache-Control: no-store`.
If the API itself is unreachable, the page reports **Health check failed**.
Restart the affected server after changing its environment file.

To test an outage while keeping the main app and PostgreSQL online, use a
separate checkout with `npm ci`. In that checkout only, point `DATABASE_URL`
in `server/.env` at the isolated test database. Start the temporary web app.

```sh
PORT=3100 API_ORIGIN=http://127.0.0.1:4100 npm run dev -w client
```

Start the temporary API in a second terminal with a closed port overriding the
database setting. Choose another unused port if 55439 is occupied.

```sh
API_PORT=4100 DATABASE_URL=postgresql://127.0.0.1:55439/coachingflow_test npm run dev -w server
```

In another terminal, check the temporary app. Both endpoints should return 503.

```sh
CF_WEB_ORIGIN=http://127.0.0.1:3100 CF_API_ORIGIN=http://127.0.0.1:4100 \
  node acceptance/check-health.mjs --unavailable
```

Open [the temporary page](http://127.0.0.1:3100) and confirm **Database
unavailable**. Stop just the temporary API with Ctrl+C and restart it with
`API_PORT=4100 npm run dev -w server` to pick up the working test database URL.
Select **Retry** on the same page. Expect **Database connected**.
Stop both temporary servers with Ctrl+C.
