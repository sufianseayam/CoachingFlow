# CoachingFlow AI · Implementation log

**Current state** · CF-01 verified. The npm workspace builds and both apps start locally.
**Next action** · CF-02. Connect the health endpoint and verify recovery through the browser.

Use `pending`, `active`, `blocked` or `verified`. Replace the two lines above after a work session. Record the actual checks under the table. These identifiers match `CoachingFlow-Codex-Plan.md`.

| Run | ID | Deliverable | State | Evidence or obstacle |
| --- | --- | --- | --- | --- |
| 1 | CF-01 | Workspace and root commands | verified | Clean npm ci, root dev and check passed |
| 1 | CF-02 | Next.js to Express to PostgreSQL | pending | — |
| 2 | CF-03 | Migrations and atomic owner signup | pending | — |
| 2 | CF-04 | Sessions, invitations and access | pending | — |
| 3 | CF-05 | Student directory and linked accounts | pending | — |
| 3 | CF-06 | Teacher assignment and enrollment | pending | — |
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

- The folder contained the planning kit only. Initialized one Git root on `main` with no commits. Node 24.15.0, npm 11.12.1, Git 2.50.1 and PostgreSQL 17.12 tools are installed on Apple Silicon. The existing service on 5432 requires credentials.
- Added npm workspaces, strict TypeScript, Next.js App Router and Tailwind in `client/`, Express in `server/`, environment examples and root commands. A single lockfile pins the dependencies for both apps. Zod rejects invalid API settings without printing values.
- `npm run dev` started the web app on 3000 (HTTP 200) and Express on 4000 (HTTP 404 at the unmapped root). `git check-ignore` confirmed local settings and database files are excluded.
- Resolved an npm conflict with deprecated ESLint 9 by generating a fresh lockfile using ESLint 10 and the Next.js and React Hooks plugins. `npm ci` succeeded with zero reported vulnerabilities. `npm run check` passed lint, strict type checks, two configuration tests and both builds without database settings.
- Next up was CF-02, using a separate local PostgreSQL cluster to avoid changing the password-protected service.


## Decisions to preserve

- The authoritative fee, attendance and score values come from PostgreSQL.
- A student record can exist before that student joins with an account.
- The demo data set and the reconciliation test data set are separate.
- Release preparation is local. Publication is a separate decision.
