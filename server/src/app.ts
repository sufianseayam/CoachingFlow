import express from "express";
import type { Pool } from "pg";
import { healthRoutes } from "./modules/health/health.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { centerRoutes } from "./modules/auth/center.routes.js";
import { authConfig, forbidden } from "./modules/auth/tokens.js";
import { studentRoutes } from "./modules/students/routes.js";
import { batchRoutes } from "./modules/batches/routes.js";
import { handleError } from "./http.js";

export function createApp(pool: Pool | undefined, config = authConfig(process.env)) {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use("/api/v1/health", healthRoutes(pool));
  app.use("/api/v1", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!pool) return res.status(503).json({ error: "Database unavailable." });
    if (!["GET", "HEAD"].includes(req.method) &&
        (req.get("Origin") !== config.origin || req.get("X-CoachingFlow") !== "1")) {
      return next(forbidden());
    }
    next();
  }, express.json({ limit: "12kb" }));
  if (pool) {
    app.use("/api/v1/auth", authRoutes(pool, config));
    app.use("/api/v1/batches", batchRoutes(pool, config));
    app.use("/api/v1/students", studentRoutes(pool, config));
    app.use("/api/v1/centers", centerRoutes(pool, config));
  }
  app.use(handleError);
  return app;
}
