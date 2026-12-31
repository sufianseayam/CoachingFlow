import { Router } from "express";
import type { Pool } from "pg";
import { z } from "zod";
import { scoped } from "../auth/scoped.js";
import type { AuthConfig } from "../auth/tokens.js";
import { search, student } from "./input.js";
import { archive, detail, directory, save } from "./service.js";

export function studentRoutes(pool: Pool, config: AuthConfig) {
  const router = Router();
  const run = scoped(pool, config);
  router.get("/", run(["owner"], (db, member, req) => directory(db, member, search.parse(req.query))));
  router.post("/", run(["owner"], (db, member, req) => save(db, member, student.parse(req.body)), 201));
  router.get("/me", run(["student"], (db, member) => detail(db, member, null)));
  router.get("/:id", run(["owner","student"], (db, member, req) =>
    detail(db, member, z.uuid().parse(req.params.id))));
  router.patch("/:id", run(["owner"], (db, member, req) =>
    save(db, member, student.parse(req.body), z.uuid().parse(req.params.id))));
  router.post("/:id/archive", run(["owner"], (db, member, req) =>
    archive(db, member, z.uuid().parse(req.params.id))));
  return router;
}
