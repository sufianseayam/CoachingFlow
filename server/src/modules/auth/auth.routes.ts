import { Router } from "express";
import type { Pool } from "pg";
import { registration } from "./input.js";
import { register } from "./register.js";

export function authRoutes(pool: Pool) {
  const router = Router();
  router.post("/register", async (req, res) => {
    res.status(201).json(await register(pool, registration.parse(req.body)));
  });
  return router;
}
