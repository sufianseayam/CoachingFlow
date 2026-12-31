import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
import { createPool } from "./db/pool.js";

const { API_PORT, DATABASE_URL } = readConfig(process.env);
const pool = createPool(DATABASE_URL);
const server = createApp(pool).listen(API_PORT, "127.0.0.1", (error) => {
  if (error) {
    console.error(`Could not start the API on port ${API_PORT}.`);
    process.exitCode = 1;
    return;
  }
  console.log(`CoachingFlow API listening on http://127.0.0.1:${API_PORT}`);
});

function shutdown() {
  server.close(() => void pool?.end());
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
