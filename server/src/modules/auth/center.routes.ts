import { Router } from "express";
import type { Pool } from "pg";
import { authenticate } from "./auth.routes.js";
import { invite, members } from "./invitation.service.js";
import { invitation, selection } from "./input.js";
import type { AuthConfig } from "./tokens.js";

export function centerRoutes(pool: Pool, config: AuthConfig) {
  const router = Router();
  router.get("/:centerId/members", async (req, res) => {
    const identity = await authenticate(req, config);
    const { centerId } = selection.parse(req.params);
    res.json(await members(pool, identity, centerId));
  });
  router.post("/:centerId/invitations", async (req, res) => {
    const identity = await authenticate(req, config);
    const { centerId } = selection.parse(req.params);
    const result = await invite(pool, identity, centerId, invitation.parse(req.body));
    res.status(201).json(result);
  });
  return router;
}
