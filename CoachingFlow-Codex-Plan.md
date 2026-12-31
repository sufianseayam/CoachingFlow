# CoachingFlow AI · Implementation plan for Codex desktop

**First milestone** · Open one page on your Mac that proves Next.js can reach Express and PostgreSQL. Each later run delivers one more part of the same coaching-center workflow.

| Run | Milestones | Demonstrate before moving on |
| --- | --- | --- |
| 1 | CF-01–02 | The browser reports the real database connection and handles an outage |
| 2 | CF-03–04 | Two owners see separate centers. A teacher joins by invitation |
| 3 | CF-05–06 | Rafi appears in his teacher’s batch roster |
| 4 | CF-07–08 | Rafi sees 80% attendance and three published scores |
| 5 | CF-09–10 | A ৳1,000 receipt leaves ৳500 due even after a retry |
| 6 | CF-11–12 | The teacher reviews a Bangla study plan grounded in topic scores |
| 7 | CF-13 | The owner asks in Banglish and sees the same ৳500 as the invoice list |
| 8 | CF-14 | A clean local checkout can reproduce the demo and pass the test suite |

## Start on your Mac

1. Extract the ZIP into a fresh folder. In the desktop app choose **Codex**, open the **CoachingFlow** folder containing `AGENTS.md` and use a local chat. If you already have code, bring in the planning files without overwriting existing instructions or work. Keep the whole project open so Codex can see both apps.
2. Use the first prompt below. Ask Codex to inspect Node, npm, Git and the local PostgreSQL server. It can scaffold both apps. A Gemini key is unnecessary for this first run.
3. For an existing PostgreSQL installation, configure separate local development and test databases. Examples are `coachingflow_dev` and `coachingflow_test`. Set `DATABASE_URL` and `TEST_DATABASE_URL` in the ignored `server/.env` when needed. Keep credentials out of chat.
4. After each run, use `/review` in the Git repository and choose **Review uncommitted changes** before committing. Ask Codex to repair confirmed issues and rerun the checks. Then send the next prompt. For an interactive planning pass use `/plan` first and return to implementation mode when ready.
5. The eight prompts use `/goal` to request continued work toward a specific outcome. A normal prompt without the prefix also describes the task. Use one writing chat for dependent features. Keep each run small enough to review.

**Using this Markdown file alone** · Save it at the root of the project. If the companion files are absent, start with this instruction before Run 1.

```text
Read CoachingFlow-Codex-Plan.md. Create missing root AGENTS.md and PROGRESS.md from its working rules and 14 milestones. Create acceptance/check-health.mjs and acceptance/demo-cases.json from the described HTTP and data examples. Preserve existing files. Then implement Run 1 and report the actual verification results.
```

## How Codex should work

- Read `AGENTS.md`, this plan and `PROGRESS.md` at the beginning of each run. Inspect the existing code, check prior dependencies, give a short approach and implement the requested scope. Preserve work in progress.
- Complete one milestone at a time. Write the database change and query, implement an Express service, connect its Next.js page and test both normal use and failure conditions. Fix failures and rerun. Use `acceptance/demo-cases.json` as test data with expected values, never as a dashboard data source.
- For each completed run, run `npm run check`. From Run 2 also run `npm run test:db` against isolated PostgreSQL. From Run 8 include `npm run test:e2e`. Test the changed screens at phone and desktop widths. Preserve failures and skipped checks in `PROGRESS.md`. A missing service is a recorded gap in verification.
- End with files changed, commands and observed results, one SQL decision explained simply, a quick demo and the next ID. Keep the entire implementation local unless the owner requests publication. Do not expose secrets, delete user data or send messages.

## Technical contract

| Area | Implementation |
| --- | --- |
| Web | Next.js App Router, TypeScript, Tailwind CSS. Accessible forms, responsive tables, loading, empty, error and retry states |
| API | Express and TypeScript, feature modules under `server/src/modules`, Zod validation, versioned API under `/api/v1` |
| Storage | PostgreSQL via `pg.Pool`, raw parameterized SQL, versioned migrations, foreign keys and unique indexes |
| Access | Short-lived access JWTs, rotating refresh sessions, owner, teacher and student permissions per center |
| AI | Server-side Gemini adapter plus a deterministic mock, typed read-only tools, reviewed student reports |
| Local defaults | Next.js on 3000, Express on 4000, business calendar in `Asia/Dhaka`, amounts in BDT |

Keep the browser on the same origin by proxying `/api/v1/*` to Express. Use the verified membership to scope every query. Validate the requested record belongs to that center. Add batch and individual ownership checks as needed. Store exact monetary values as `NUMERIC(12,2)` or integer poisha. Fixture amounts use **100 poisha per taka**. All API paths below include the `/api/v1` prefix unless shown as a page.

## Run 1 · Make the first page work

```text
/goal Read AGENTS.md, CoachingFlow-Codex-Plan.md and PROGRESS.md. Implement Run 1 only, CF-01 and CF-02. Inspect my Mac setup, scaffold the apps and connect real local PostgreSQL. Run the checks, fix failures, update PROGRESS.md and give me the local URL and test results. Leave the changes for review. Stop before authentication.
```

### CF-01 · Create the workspace

- Inspect the folder and Git status. Initialize Git if this is a fresh folder outside a repository. Scaffold `client/` and `server/` with npm and strict TypeScript. Keep the planning kit at the root. Avoid a nested Git repository.
- Create root commands `npm run dev`, `npm run build` and `npm run check`. The development command starts both apps. The check command runs lint, type checks, fast tests and both production builds. Keep secrets ignored and add placeholder-only environment examples.
- Document the commands in `README.md`. Preserve the original quick-start instructions.

**Verify** · Both apps start from the root. Each builds without a live external service. A fresh install can use the recorded lockfiles.

### CF-02 · Check PostgreSQL from the browser

- Configure one shared pool. Implement `GET /api/v1/health` with a short timeout and `SELECT 1`. Return exactly `{"database":"connected"}` with 200 or `{"database":"unavailable"}` with 503. Keep connection details private.
- Route the same path through Next.js with caching disabled. Show a connection status and Retry button on the first page. Once dashboards exist, retain the status under a small diagnostics page.
- Run `node acceptance/check-health.mjs` while both apps are running. Use a separate temporary test instance with an unreachable database address for `node acceptance/check-health.mjs --unavailable`. Override `CF_API_ORIGIN` and `CF_WEB_ORIGIN` for alternate local ports. Leave the user's PostgreSQL service running.

**Verify** · The script passes against both the direct API and the web proxy in both scenarios. Confirm the browser changes from the failure message to “Database connected” after recovery. Show the local URL.

## Run 2 · Make two centers independent

```text
/goal Implement Run 2, CF-03 and CF-04, following the project plan. Build owner registration, login, refresh, logout and teacher invitations. Test with two centers in a separate PostgreSQL database. Prove that changing an ID cannot expose another center. Update PROGRESS.md and leave the diff for review.
```

### CF-03 · Register the owner atomically

- Add a migration runner, an applied-migration log and `npm run db:migrate`. Create `users`, `coaching_centers`, `memberships`, `refresh_sessions` and `invitations`. Normalize email, use an established password hashing library and make membership unique per center and user.
- Connect `/register` to `POST /api/v1/auth/register`. Use one checked-out database client and a transaction to create the user, center and owner membership. Roll back on failure and always release the client.
- Add `npm run test:db` against a dedicated test database. Validate the target before cleanup. Seed two fictional centers and independent owners.

**Verify** · Duplicate email cannot create another center. A forced error halfway through registration leaves zero orphan rows. Reapplying migrations is safe.

### CF-04 · Authenticate and authorize

- Implement login, refresh, logout and current-user routes under `/api/v1/auth`. Use short-lived access JWTs, revocable refresh sessions, HTTP-only refresh cookies, secure production flags and CSRF protections for cookie-authenticated writes.
- Add center selection, navigation and role checks in Express. Create expiring, single-use invitations tied to center, email and role. Let the owner copy a local invite link. Student linking follows in CF-05.
- Add authorization tests for anonymous requests, an owner in a different center, revoked membership and a teacher trying to access owner-only functionality.

**Verify** · An anonymous call receives 401, an unauthorized role receives 403, and inaccessible records reveal no other center’s details. Replaying an invite or a revoked refresh token fails.

## Run 3 · Build the roster

```text
/goal Implement Run 3, CF-05 and CF-06. Build student management, teacher assignment and enrollment end to end. Verify student isolation, duplicate enrollment and two concurrent requests for the final seat using PostgreSQL. Show the roster and record evidence in PROGRESS.md.
```

### CF-05 · Add students

- Create `students` with a center-scoped student code, optional membership link, name and archive date. Add owner actions to create, list, search, paginate, edit and archive under `/api/v1/students`.
- Build `/dashboard/students` and the student details page. Link an accepted student invite to the intended record only. Keep historical records when a student is archived.

**Verify** · Center A has Rafi and center B has Mira, both with code `ST-001`. Each owner finds only the correct student. A student has access only to their own record.

### CF-06 · Assign teachers and enroll students

- Add `subjects`, `batches`, `batch_teachers` and `enrollments`. Implement batch creation, assignment, enrollment, withdrawal and a joined roster. Use a positive capacity and a nonnegative monthly fee.
- Use a partial unique index for active enrollments. Lock the batch row before counting seats and inserting within one transaction. Apply the same protection to every enrollment path.

**Verify** · Create SSC Mathematics A with 30 seats at ৳1,500 a month. An assigned teacher sees Rafi. A second active enrollment fails. With 29 seats occupied, two concurrent requests accept exactly one student. The same student may join a different batch.

## Run 4 · Publish an academic record

```text
/goal Implement Run 4, CF-07 and CF-08. Build attendance and exams with teacher entry and student read-only views. Use the supplied fixtures. Prove 80% attendance, the 27 percentage-point drop and draft privacy. Update PROGRESS.md with the actual checks.
```

### CF-07 · Take attendance

- Add `class_sessions` and `attendance`. Use dates of enrollment to build the eligible roster for a session. Teach the UI to save and correct a full register via `PUT /api/v1/sessions/:id/attendance`.
- Restrict editing to the assigned teacher or owner. Store one mark per student per session. Finalize only after every eligible student is marked. Count present and late as attended. Exclude draft sessions.

**Verify** · Three present, one late and one absent give 80%. A repeated save leaves five records. Show “No classes yet” when no sessions qualify.

### CF-08 · Publish results

- Add `exams`, `exam_results`, `exam_topics` and `topic_results`. Validate each mark and maximum. Where topic scores exist, require both earned and maximum sums to match the total.
- Build a teacher marks grid with draft, preview and publish. Build a student performance page showing dated published results. Normalize scores to percentages before comparing different exams.

**Verify** · 15/20, 13/20 and 12/25 yield 75%, 65% and 48%. The change from the first exam is −27 percentage points. A fourth draft stays hidden from students and AI inputs.

## Run 5 · Record a payment exactly once

```text
/goal Implement Run 5, CF-09 and CF-10. Build monthly billing, partial payments and receipts. Use real PostgreSQL tests for retry safety and simultaneous payments. Demonstrate that two attempts to settle a ৳500 balance can collect only ৳500. Record evidence in PROGRESS.md.
```

### CF-09 · Generate monthly invoices

- Add `invoices` and owner-only `POST /api/v1/invoices/generate`. Use the first date of the selected Dhaka calendar month. For this MVP, bill the full monthly fee for any enrollment active during that month. Preserve the historical amount on the invoice.
- Enforce one invoice per center, enrollment and month. Add a month picker, count of created and skipped rows, and a filtered invoice table.

**Verify** · Generate January 2027 twice. Rafi has one ৳1,500 invoice. A later fee change leaves that amount unchanged.

### CF-10 · Handle retries and concurrent payments

- Add `payments` and `POST /api/v1/invoices/:id/payments`. Record manual collections, actor, date, exact amount and a unique, center-scoped submission key. Reuse that key on retries. Show a receipt and the updated balance.
- Use one client per transaction. Lock the scoped invoice with `SELECT ... FOR UPDATE`. Return the existing receipt for the same request key and input. Reject conflicting reuse. Compute remaining dues from confirmed payments under the lock. Reject overpayment and nonpositive amounts. Commit or roll back and release the client.

**Verify** · A ৳1,000 payment followed by a retry leaves one receipt and ৳500 due. Starting there, concurrent distinct ৳500 payments result in exactly one additional receipt. Teachers and students cannot record payments.

## Run 6 · Produce a study recommendation with evidence

```text
/goal Implement Run 6, CF-11 and CF-12. Build SQL-backed dashboards, then add a teacher-reviewed study plan with a mock and a server-side Gemini adapter. Verify the month boundary, invoice totals, privacy and missing-topic fallback. Record live and mocked checks separately in PROGRESS.md.
```

### CF-11 · Calculate the dashboard metrics

- Add `GET /api/v1/reports/overview?month=2027-01` for owners. Count distinct students. Group confirmed payments per invoice before aggregating. Separate fees billed in the selected month, remaining balance on those invoices and cash collected in that month. Make each metric link to a filtered breakdown.
- Give teachers attendance and subject summaries for assigned batches. Give students their private report cards. Reuse the same query services for the assistant in Run 7.

**Verify** · In an isolated test, three ৳1,500 invoices receive ৳0, ৳600 + ৳400 and ৳1,500. The result is ৳4,500 billed, ৳2,500 collected and ৳2,000 due across two invoices. A receipt at 18:15 UTC on January 31 falls in February in Dhaka while reducing the January invoice balance.

### CF-12 · Generate and approve a study plan

- Build `POST /api/v1/students/:id/study-plan` and `ai_reports`. Implement a provider interface with a deterministic mock and a real Gemini adapter. Configure `GEMINI_API_KEY` only on the server. Provide a clear mock indicator and explicit provider selection.
- Send the minimum academic context, including published scores, topic marks, attendance and available study time. Exclude names, contacts, fees and account identifiers. Validate structured output with Zod. Keep numerical claims tied to the original metrics.
- Add Bangla and English output, three practice activities, editable drafts, teacher approval and a private student view. Keep source exam IDs and invalidate outdated recommendations after marks change.

**Verify** · The 12/25 exam contains 4/15 Algebra and 8/10 Geometry. The plan recommends Algebra practice. Removing topic scores yields general revision only. An unapproved draft is invisible to the student. A provider timeout leaves the report card usable. A missing key does not block mock-based development.

## Run 7 · Answer the owner’s question

```text
/goal Implement Run 7, CF-13. Connect Bangla, English and Banglish questions to three authorized read-only report functions. Use the existing SQL services. Compare the assistant with the dashboard, test denied requests and provider failure, and update PROGRESS.md.
```

### CF-13 · Add the business assistant

Implement owner-only `POST /api/v1/ai/chat`. Allow only these proposed functions.

| Tool | Example question | Source to display |
| --- | --- | --- |
| `getOutstandingFees(month)` | January 2027 e koto taka due? | Invoice month, amount and filtered list |
| `getCollections(month)` | এই মাসে কত টাকা পেয়েছি? | Receipt dates and cash received |
| `getBatchAttendance(month)` | Which batch had the lowest attendance in January 2027? | Batch, percentage and session count |

- Validate the tool name and arguments, resolve relative dates in Dhaka, and use the selected month or ask when a month is missing. Check membership and role on every tool call. The server supplies the center. Do not accept a model-supplied center or execute model-generated SQL.
- Return the amount and filtered report link directly from Express. Use the LLM for wording. Keep only necessary aggregate data in the request. Add timeouts, rate limiting and manual report buttons for outages.

**Verify** · Use the single January demo invoice after the first payment. All three languages must lead to ৳500 due and the same invoice link. Use separate fixtures for the payment race and multi-invoice test. Check that a request to delete an invoice or inspect center B cannot perform an action or reveal its data. Distinguish no invoices from fully paid invoices.

## Run 8 · Prove the demo works

```text
/goal Implement Run 8, CF-14. Verify the entire demo in an isolated checkout or disposable copy, exercise all three roles, and fix confirmed regressions. Add CI, setup instructions, an ERD and a deployment checklist. Report tests and remaining risks. Keep the result local and ready for review.
```

### CF-14 · Reproduce the release

- Add `npm run db:seed:demo` for fictional data and `npm run test:e2e` for browser tests. Ensure the demo seed is repeatable and separate from integration tests. Keep demo credentials out of public source. Use a separate disposable checkout or copy to verify clean installation with lockfiles.
- Run migrations, seed, `npm run check`, `npm run test:db` and `npm run test:e2e`. Configure CI with a temporary PostgreSQL service and a deterministic AI mock. Check the phone layout, keyboard navigation, Bangla rendering and empty states.
- Document architecture, ERD, local setup, environment variable names, API examples, test commands, screenshots and any unverified live features. Prepare deployment steps in order for a managed database, Express, then Next.js. Include migration, backup, cookie, proxy and rollback checks.

**Verify** · Use this 90-second walkthrough. The demo begins with one unpaid January invoice, a draft third exam and five finalized sessions. Open separate browser contexts for each account.

| Time | Role | Action and visible outcome |
| --- | --- | --- |
| 0–15s | Teacher | Open SSC Mathematics A and show Rafi at 80% attendance |
| 15–40s | Teacher | Publish 12/25, show the 27-point decline, generate and approve a Bangla practice plan |
| 40–55s | Student | Open the approved Algebra plan and private marks |
| 55–75s | Owner | Collect ৳1,000. The balance drops from ৳1,500 to ৳500 |
| 75–90s | Owner | Ask “January 2027 e koto taka due?” and follow the ৳500 answer to the invoice |

## Prompts for later sessions

**Continue from the last verified point**

```text
Read AGENTS.md, CoachingFlow-Codex-Plan.md and PROGRESS.md. Compare the last recorded state with Git and the actual code. Resume the first incomplete run. Reproduce and fix any blocker before dependent work. Run its checks, update evidence and stop at that run’s review point.
```

**Repair a review finding**

```text
Reproduce each review finding against the current implementation. For each confirmed issue add a regression test, make the smallest correct fix and rerun the affected checks. Explain any finding you could not reproduce. Update PROGRESS.md and stay in the current scope.
```

**Run multiple milestones autonomously**

```text
/goal Implement the remaining CoachingFlow MVP through CF-14 using AGENTS.md, CoachingFlow-Codex-Plan.md and PROGRESS.md. Work in order. After every milestone run its acceptance checks, fix failures and record evidence. Continue automatically when checks pass. If a real blocker prevents verification, complete independent work in the current run and report the exact missing prerequisite. Use mock AI when there is no key. Keep the work local, leave changes for review and do not deploy.
```

For a first project, use the individual runs until you have reviewed access control and payment handling. The longer prompt is available when you prefer fewer checkpoints. A later chat can resume from the recorded evidence.

## Later releases

Guardian accounts, automated notifications, CSV imports, expense tracking, questions from uploaded notes, pgvector retrieval, Redis, BullMQ and subscriptions are separate follow-ups. Prioritize them after the full student and payment demo works.

## Reference links

- [Desktop app and project folders](https://learn.chatgpt.com/docs/app)
- [Project instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Long-running work and goals](https://learn.chatgpt.com/docs/long-running-work)
- [Reviewing local Git changes](https://learn.chatgpt.com/docs/code-review?surface=app)
- [OpenAI’s example of milestone-based development](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex)
- [Transactions with node-postgres](https://node-postgres.com/features/transactions)
- [PostgreSQL row locks](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS)
- [Gemini function calling](https://ai.google.dev/gemini-api/docs/function-calling)
