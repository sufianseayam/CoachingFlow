import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { HttpError } from "../../http.js";

export const accessSeconds = 600;
export const newToken = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const unauthorized = () => new HttpError(401, "Please sign in again.");
export const forbidden = () => new HttpError(403, "Access denied.");

export function authConfig(env: NodeJS.ProcessEnv) {
  const secure = env.NODE_ENV === "production";
  const origin = env.WEB_ORIGIN ?? (secure ? "" : "http://127.0.0.1:3000");
  const secret = env.JWT_SECRET ?? (secure ? "" : newToken());
  if (!z.url({ protocol: secure ? /^https$/ : /^https?$/ }).safeParse(origin).success ||
      new URL(origin).origin !== origin || secret.length < 32) {
    throw new Error("Check WEB_ORIGIN and JWT_SECRET in server settings.");
  }
  return { origin, secure, secret: new TextEncoder().encode(secret) };
}
export type AuthConfig = ReturnType<typeof authConfig>;

const claims = z.object({ sub: z.uuid(), sid: z.uuid(), exp: z.number() });
export type Identity = z.infer<typeof claims>;

export async function signAccess(config: AuthConfig, userId: string, sessionId: string) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer("coachingflow").setAudience("coachingflow-api")
    .setSubject(userId).setIssuedAt().setExpirationTime(`${accessSeconds}s`)
    .sign(config.secret);
}

export async function verifyAccess(config: AuthConfig, token?: string): Promise<Identity> {
  if (!token) throw unauthorized();
  try {
    const { payload } = await jwtVerify(token, config.secret, {
      algorithms: ["HS256"], issuer: "coachingflow", audience: "coachingflow-api", typ: "JWT",
    });
    return claims.parse(payload);
  } catch {
    throw unauthorized();
  }
}
