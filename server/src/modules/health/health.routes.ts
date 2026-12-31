import { Router } from "express";
import type { Pool } from "pg";
import { databaseIsReady } from "./health.service.js";

export function healthRoutes(pool: Pool | undefined) {
  const router = Router();

  router.get("/", async (_request, response) => {
    const ready = await databaseIsReady(pool);
    response
      .set("Cache-Control", "no-store")
      .status(ready ? 200 : 503)
      .json({ database: ready ? "connected" : "unavailable" });
  });

  return router;
}
