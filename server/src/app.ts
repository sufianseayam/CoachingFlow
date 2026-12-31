import express from "express";
import type { Pool } from "pg";
import { healthRoutes } from "./modules/health/health.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { handleError } from "./http.js";

export function createApp(pool: Pool | undefined) {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use("/api/v1/health", healthRoutes(pool));
  app.use("/api/v1", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!pool) return res.status(503).json({ error: "Database unavailable." });
    next();
  }, express.json({ limit: "12kb" }));
  if (pool) app.use("/api/v1/auth", authRoutes(pool));
  app.use(handleError);
  return app;
}
