import express from "express";
import type { Pool } from "pg";
import { healthRoutes } from "./modules/health/health.routes.js";

export function createApp(pool: Pool | undefined) {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use("/api/v1/health", healthRoutes(pool));
  return app;
}
