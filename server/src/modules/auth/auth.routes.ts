import { Router, type Request, type Response } from "express";
import { parse } from "cookie";
import type { Pool } from "pg";
import { acceptance, credentials, registration, selection } from "./input.js";
import { register } from "./register.js";
import { currentUser, login, logout, refresh, selectCenter, type startSession } from "./session.service.js";
import { accessSeconds, signAccess, verifyAccess, type AuthConfig } from "./tokens.js";
import { accept } from "./invitation.service.js";

const accessName = "cf_access";
const refreshName = "cf_refresh";
const path = "/api/v1";

export function authenticate(req: Request, config: AuthConfig) {
  return verifyAccess(config, parse(req.headers.cookie ?? "")[accessName]);
}

export function authRoutes(pool: Pool, config: AuthConfig) {
  const router = Router();
  const settings = { httpOnly: true, secure: config.secure, sameSite: "lax" as const };
  const refreshPath = path + "/auth";
  async function issue(res: Response, session: Awaited<ReturnType<typeof startSession>>) {
    const jwt = await signAccess(config, session.userId, session.sessionId);
    res.cookie(accessName, jwt, { ...settings, path, maxAge: accessSeconds * 1000 });
    res.cookie(refreshName, session.token, { ...settings, path: refreshPath, expires: session.expires });
    res.json({ ok: true });
  }
  router.post("/register", async (req, res) => {
    res.status(201).json(await register(pool, registration.parse(req.body)));
  });
  router.post("/login", async (req, res) => {
    const input = credentials.parse(req.body);
    await issue(res, await login(pool, input.email, input.password));
  });
  router.post("/refresh", async (req, res) => {
    await issue(res, await refresh(pool, parse(req.headers.cookie ?? "")[refreshName]));
  });
  router.post("/logout", async (req, res) => {
    await logout(pool, parse(req.headers.cookie ?? "")[refreshName]);
    res.clearCookie(accessName, { ...settings, path });
    res.clearCookie(refreshName, { ...settings, path: refreshPath });
    res.json({ ok: true });
  });
  router.get("/me", async (req, res) => {
    res.json(await currentUser(pool, await authenticate(req, config)));
  });
  router.post("/select-center", async (req, res) => {
    const identity = await authenticate(req, config);
    const { centerId } = selection.parse(req.body);
    await selectCenter(pool, identity, centerId);
    res.json({ ok: true });
  });
  router.post("/accept-invitation", async (req, res) => {
    await issue(res, await accept(pool, acceptance.parse(req.body)));
  });
  return router;
}
