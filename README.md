# CoachingFlow AI · Start here

**Run 1 is complete.** Open [System status](http://127.0.0.1:3000) with the
development servers running. Next.js calls Express, which runs a real PostgreSQL
query. See [Application setup](#application-setup) to start the app.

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

### Run 1 workspace

Use Node.js 22.13+ and npm. Run commands in the folder containing this README.
The root lockfile covers both workspaces. The development servers bind to loopback.

1. Run `npm ci` on a fresh checkout.
2. For a new setup, create two local PostgreSQL databases, for example
   `coachingflow_dev` and `coachingflow_test`. Use `cp -n server/.env.example server/.env`
   and edit the ignored file with the corresponding connection strings.
   `DATABASE_URL` is for development. Reserve `TEST_DATABASE_URL` for the separate
   test database. No schema or migration is needed for the health check.
3. Run `npm run dev`. Open [System status](http://127.0.0.1:3000) and select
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
| `npm run check` | Run lint, type checks, tests and both builds in order |

Keep connection strings in `server/.env` only. See `server/.env.example` for the
variable names. The client needs no secrets. To change the local ports, set
`API_PORT` in `server/.env`, set the matching `API_ORIGIN` in `client/.env.local`
(see `client/.env.example`) and run e.g. `PORT=3100 npm run dev`.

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
