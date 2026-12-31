# CoachingFlow AI · Implementation log

**Current state** · Run 3 verified. Owners manage student accounts, teachers, batches and enrollment. Teachers can view assigned rosters.

**Next action** · Run 4 begins with CF-07, the attendance register. CF-08 follows with exams and results.

Use `pending`, `active`, `blocked` or `verified`. Replace the two lines above after a work session. Record the actual checks under the table. These identifiers match `CoachingFlow-Codex-Plan.md`.

| Run | ID | Deliverable | State | Evidence or obstacle |
| --- | --- | --- | --- | --- |
| 1 | CF-01 | Workspace and root commands | verified | Clean npm ci, root dev and check passed |
| 1 | CF-02 | Next.js to Express to PostgreSQL | verified | Direct and proxied 200 and 503 passed. Browser Retry recovered on phone and desktop |
| 2 | CF-03 | Migrations and atomic owner signup | verified | Migration replay, duplicate and rollback tests passed |
| 2 | CF-04 | Sessions, invitations and access | verified | Isolation, revocation, concurrent redemption and browser walkthrough passed |
| 3 | CF-05 | Student directory and linked accounts | verified | Isolation, paging, editing, archive and account links passed |
| 3 | CF-06 | Teacher assignment and enrollment | verified | Assigned roster and seat race passed, one seat awarded at 29/30 |
| 4 | CF-07 | Attendance register | pending | — |
| 4 | CF-08 | Exams and private results | pending | — |
| 5 | CF-09 | Monthly invoices | pending | — |
| 5 | CF-10 | Partial payments and receipts | pending | — |
| 6 | CF-11 | Role dashboards and verified metrics | pending | — |
| 6 | CF-12 | Teacher-reviewed AI plans | pending | — |
| 7 | CF-13 | Read-only owner assistant | pending | — |
| 8 | CF-14 | Release checks and demo | pending | — |

## Session notes

### 2026-12-31 · CF-01

- The folder contained the planning kit only. Initialized one Git root on `main`. Node 24.15.0, npm 11.12.1, Git 2.50.1 and PostgreSQL 17.12 tools are installed on Apple Silicon. The existing service on 5432 requires credentials.
- Added npm workspaces, strict TypeScript, Next.js App Router and Tailwind in `client/`, Express in `server/`, environment examples and root commands. A single lockfile pins the dependencies for both apps. Zod rejects invalid API settings without printing values.
- `npm run dev` started the web app on 3000 (HTTP 200) and Express on 4000 (HTTP 404 at the unmapped root). `git check-ignore` confirmed local settings and database files are excluded.
- Resolved an npm conflict with deprecated ESLint 9 by generating a fresh lockfile using ESLint 10 and the Next.js and React Hooks plugins. `npm ci` succeeded with zero reported vulnerabilities. `npm run check` passed lint, strict type checks, two configuration tests and both builds without database settings.
- Next up was CF-02, using a separate local PostgreSQL cluster to avoid changing the password-protected service.

### 2026-12-31 · CF-02

- Added the shared pool in `server/src/db` and separated the health route from its SQL service in `server/src/modules/health`. Next.js rewrites `/api/v1/*` to Express. The status page validates the response with Zod, distinguishes an unavailable database from an unreachable API, and offers keyboard-accessible Retry.
- Each request runs `SELECT 1`. It asks PostgreSQL to return a constant, proving the server can execute a query without needing tables or reading student records. The pool reuses connections. Connection and query timeouts are each 1.5 seconds. A stalled socket returned unavailable in 1,502 ms. The response and browser request both disable caching.
- Started a loopback-only PostgreSQL 17 cluster on port 5433 in ignored `.local/`. Verified distinct `coachingflow_dev` and `coachingflow_test` databases using separate non-superuser roles. Credentials stay in ignored `server/.env`. The original PostgreSQL service on 5432 remained online.

| Verification | Observed result |
| --- | --- |
| Fresh `npm ci` and `npm run check` in a copy without database settings | Install succeeded. Lint, type checks, 3 client and 4 server tests and both production builds passed |
| `npm run check` in the project | All checks passed, 7 tests passed, none skipped |
| `npm run dev` and `node acceptance/check-health.mjs` | Express on 4000 and the Next.js proxy on 3000 both returned HTTP 200 with only `{"database":"connected"}` |
| `CF_API_ORIGIN=http://127.0.0.1:4100 CF_WEB_ORIGIN=http://127.0.0.1:3100 node acceptance/check-health.mjs --unavailable` | With a closed database port, both temporary endpoints returned HTTP 503 with only `{"database":"unavailable"}`. Both passed the 200 check after reconnecting to the test database |
| Chrome on the temporary app | At 390 and 1366 px, Retry changed “Database unavailable” to “Database connected” without reloading or restarting either app. Loading, API failure and empty response checks passed |
| Chrome on the development app | At 320, 390, 640 and 1366 px, no horizontal overflow. Tab then Enter triggered a fresh successful check |

**Resolved during verification** · Fixed a strict TypeScript warning in a client test. The first post-recovery command blocked the temporary database relay during a synchronous subprocess call. Running the check asynchronously kept the relay responsive. The complete outage and recovery sequence then passed.

**Try it** · Open [System status](http://127.0.0.1:3000) and select **Retry**. See [local setup](README.md#application-setup) for restart instructions. No Run 1 checks remain blocked. CF-03 and all authentication work remain pending.

### 2026-12-31 · CF-03

- Added ordered SQL migrations, a checksummed migration log, the five account tables and `POST /api/v1/auth/register`. Open [Create your center](http://127.0.0.1:3000/register). Express normalizes the email and hashes the password using Argon2id before checking out a client.
- `npm run db:migrate` applied 001 to development. A second run found no work. An advisory lock serializes migration runners. Each registration runs on one connection because PostgreSQL keeps transaction state per connection. If inserting the membership fails, rollback also removes the center and user.
- `npm run test:db` passed the database test in an isolated schema in `coachingflow_test`. Padma and Meghna had distinct owners. A normalized duplicate returned 409. A forced final-insert failure left exactly two users, two centers and two memberships.
- `npm run check` passed lint, strict type checks, all seven fast tests and both builds. Chrome verified successful keyboard registration and duplicate feedback through the proxy at 390 and 1366 px. The original health checks still passed. CF-04 was next.

### 2026-12-31 · CF-04

- Added session and invitation services under `server/src/modules/auth` and Next.js pages for sign-in, joining and center selection. The root status page still runs a live database check. [Try two centers](README.md#try-two-centers) describes the walkthrough.
- A short-lived signed access cookie identifies the user and session. Express rechecks the active membership, revocation and role in PostgreSQL. The requested center ID must match the session. A conditional `UPDATE … RETURNING` rotates refresh hashes or claims an invitation. After a competing transaction commits, the old condition no longer matches and the second request receives no row.
- Invite links are copied locally, expire in 48 hours and accept only the invited teacher email. Existing users must confirm their password. The API stores hashes of the invitation and refresh credentials. Writes require the configured web origin and a custom header.

| Final verification | Result |
| --- | --- |
| `npm ci` in an isolated copy | Installation succeeded with zero reported vulnerabilities |
| `npm run check` | ESLint, strict type checks, 5 client and 7 server tests and both builds passed |
| `npm run db:migrate` | Schema up to date after the initial migration |
| `npm run test:db` | All 5 tests passed, none skipped. Anonymous access returned 401. Cross-center and unknown IDs returned the same 403. Revoked membership, owner-only actions by teachers, wrong origins, missing CSRF header, wrong email, expired or replayed credentials were rejected |
| Concurrent requests | One refresh succeeded and one returned 401. One invitation redemption succeeded and one returned 410. Logout invalidated existing access |
| Temporary Chrome walkthrough at 390×844 and 1366×850 | Two separate owners, registration, duplicate handling, login, automatic refresh after clearing the access cookie, invitation links, teacher joining two centers, switching, logout and anonymous redirect passed. The copy button used a test clipboard. No horizontal overflow on the checked screens |
| `node acceptance/check-health.mjs` and `--unavailable` on the separate 3100/4100 instance | Direct API and proxy both passed 200 and 503 respectively. Original app remains on 3000/4000 |
| Database cleanup check | Zero test schemas left over. Development has one applied migration and no fixture accounts or centers |

**Next** · CF-05 is pending. No known Run 2 failures. The walkthrough used local HTTP. Production HTTPS, deployment, student linking and the later automated end-to-end suite were outside this run.

### 2026-12-31 · CF-05

- Added `002_students.sql`, the Express students module, the [directory](http://127.0.0.1:3000/dashboard/students), details, and student invitations. A center and student code form a unique pair. A nullable composite foreign key allows a record before signup and requires a membership in the same center when linked.
- The owner selects the student before issuing an invitation. The server uses that stored ID during acceptance, locks the record, and rejects replaced, archived or already-linked targets. Students can only view their own active record. Archiving retains the row and code.
- `npm run db:migrate` applied 002. `npm run check` passed both builds, lint, type checks and 12 fast tests. `npm run test:db` passed 7 tests. Rafi and Mira each used `ST-001` in separate centers. Cross-center reads and edits failed, and a student could not read another record.
- Chrome at 390 and 1366 px verified creation, a Bangla name edit, active and archived lists, search, invite acceptance, self view and loss of record access after archival. The first browser run used a case-sensitive locator for the capitalized Archived tab. Matching the actual accessible name fixed the test and both sizes passed. Next was CF-06.

### 2026-12-31 · CF-06

- Applied `003_batches.sql` for subjects, batches, teacher assignments and enrollment periods. The owner creates a batch with an exact `NUMERIC(12,2)` fee, manages assignments and enrolls or withdraws students. See [Build a roster](README.md#build-a-roster) for steps and endpoints.
- The API uses the verified center and checks teacher assignment before returning the roster. The teacher view excludes fees and management controls. Removing an assignment blocks the next request. Archiving a student closes open enrollments in the same transaction and preserves all prior enrollment periods.
- The enrollment service locks one batch with `FOR UPDATE` before issuing a separate active-seat count at READ COMMITTED. The second transaction sees the first commit. A partial unique index forbids duplicate active enrollment while allowing other batches and later re-enrollment.

| Final verification | Result |
| --- | --- |
| `npm run check` | Lint, strict TypeScript, 5 client and 7 server fast tests, Next.js build and Express build passed |
| `npm run test:db` | 12 passed, none skipped. Included center and role isolation, duplicate codes, private account links, stale center and archived invitation rejection, invalid capacity and fee rejection, assignment, withdrawal and re-enrollment |
| Seat race using `acceptance/demo-cases.json` | Two real requests queued on the batch lock with 29 active rows. One returned 201, the other 409, and exactly 30 seats were occupied. A direct duplicate insert failed with 23505 and cross-center insertion failed with 23503 |
| Temporary Chrome checks at 390×844 and 1366×850 | Created SSC Mathematics A, 30 seats at ৳1,500, assigned a teacher and enrolled Rafi. The teacher saw Rafi without the fee. Withdrawal, re-enrollment and removal of teacher access passed. Student and teacher invitation links used a test clipboard |
| `npm run db:migrate` and `node acceptance/check-health.mjs` | Three migrations applied, replay up to date. Direct and proxied health returned 200. Anonymous students and batches API requests returned 401 |
| Cleanup | No temporary test schemas remained. Development contained no test students, batches or enrollments |

**Next** · No known failures remain in Run 3. CF-07 and CF-08 remain pending. Browser checks used a temporary local harness. The reusable end-to-end suite is planned for Run 8.

## Decisions to preserve

- The authoritative fee, attendance and score values come from PostgreSQL.
- A student record can exist before that student joins with an account.
- The demo data set and the reconciliation test data set are separate.
- Release preparation is local. Publication is a separate decision.
