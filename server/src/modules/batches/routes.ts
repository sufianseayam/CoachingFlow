import { Router } from "express";
import type { Pool } from "pg";
import { z } from "zod";
import { scoped } from "../auth/scoped.js";
import type { AuthConfig } from "../auth/tokens.js";
import { assignment, batch, enrollment } from "./input.js";
import { assign, create, enroll, list, roster, unassign, withdraw } from "./service.js";

export function batchRoutes(pool: Pool, config: AuthConfig) {
  const router = Router();
  const run = scoped(pool, config);
  const id = z.uuid();
  router.get("/", run(["owner","teacher"], (db,m) => list(db,m)));
  router.post("/", run(["owner"], (db,m,req) => create(db,m,batch.parse(req.body)), 201));
  router.get("/:id/roster", run(["owner","teacher"], (db,m,req) => roster(db,m,id.parse(req.params.id))));
  router.post("/:id/teachers", run(["owner"], (db,m,req) =>
    assign(db,m,id.parse(req.params.id),assignment.parse(req.body).teacherId),201));
  router.delete("/:id/teachers/:teacher", run(["owner"], (db,m,req) =>
    unassign(db,m,id.parse(req.params.id),id.parse(req.params.teacher))));
  router.post("/:id/enrollments", run(["owner"], (db,m,req) =>
    enroll(db,m,id.parse(req.params.id),enrollment.parse(req.body).studentId),201));
  router.post("/:id/enrollments/:enrollment/withdraw", run(["owner"], (db,m,req) =>
    withdraw(db,m,id.parse(req.params.id),id.parse(req.params.enrollment))));
  return router;
}
