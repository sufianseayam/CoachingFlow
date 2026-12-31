import type { Request, RequestHandler } from "express";
import type { Pool, PoolClient } from "pg";
import { transaction } from "../../db/transaction.js";
import { authenticate } from "./auth.routes.js";
import { access, type Access } from "./session.service.js";
import { forbidden, type AuthConfig } from "./tokens.js";

type Action = (db: PoolClient, member: Access, request: Request) => Promise<unknown>;

export function scoped(pool: Pool, config: AuthConfig) {
  return (roles: Access["role"][], action: Action, status = 200): RequestHandler =>
    async (req, res) => {
      const identity = await authenticate(req, config);
      const result = await transaction(pool, async db => {
        const member = await access(db, identity);
        const expected = req.get("X-Center-Id");
        if (!roles.includes(member.role) || (expected && expected !== member.centerId)) throw forbidden();
        return action(db, member, req);
      });
      res.status(status).json(result);
    };
}
