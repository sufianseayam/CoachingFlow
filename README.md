# CoachingFlow AI · Start here

**This folder contains a development plan and test inputs.** Codex will create the Next.js frontend, Express backend and PostgreSQL migrations in this folder.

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

Codex will add the project-specific commands, environment variables and demo steps here as it implements each run.

### Run 1 workspace

Use Node.js 22.13+ and npm. Run commands in the folder containing this README.
The root lockfile covers both workspaces. The development servers bind to loopback.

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
