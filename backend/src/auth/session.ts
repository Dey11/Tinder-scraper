import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import type { Request, Response } from "express";
import { isManagedAccessAvailable, type AppConfig } from "../config";

export const SESSION_COOKIE = "tinder_demo_session";

export type AccessMode = "managed" | "byok";

export type AccessContext = {
  mode: AccessMode;
  sessionId: string;
  scopeId: string;
  expiresAt: Date;
};

type SessionClaims = {
  mode: AccessMode;
  sessionId: string;
  expiresAt: number;
  passkeyVersion?: string;
};

function encode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function passkeyVersion(passkey: string, sessionSecret: string): string {
  return createHmac("sha256", sessionSecret)
    .update(`passkey:${passkey}`)
    .digest("base64url");
}

export function passkeysMatch(candidate: string, expected: string): boolean {
  const candidateDigest = createHash("sha256").update(candidate).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateDigest, expectedDigest);
}

export function createSessionToken(
  mode: AccessMode,
  config: AppConfig,
  now = Date.now(),
): { token: string; context: AccessContext } {
  const sessionId = randomUUID();
  const expiresAt = now + config.SESSION_TTL_HOURS * 60 * 60 * 1000;
  const claims: SessionClaims = {
    mode,
    sessionId,
    expiresAt,
    ...(mode === "managed" && config.APP_PASSKEY
      ? {
          passkeyVersion: passkeyVersion(
            config.APP_PASSKEY,
            config.APP_SESSION_SECRET,
          ),
        }
      : {}),
  };
  const payload = encode(JSON.stringify(claims));
  const token = `${payload}.${sign(payload, config.APP_SESSION_SECRET)}`;

  return {
    token,
    context: {
      mode,
      sessionId,
      scopeId: mode === "managed" ? "managed" : `byok:${sessionId}`,
      expiresAt: new Date(expiresAt),
    },
  };
}

export function verifySessionToken(
  token: string,
  config: AppConfig,
  now = Date.now(),
): AccessContext | null {
  const [payload, providedSignature, extra] = token.split(".");
  if (!payload || !providedSignature || extra) return null;

  const expectedSignature = sign(payload, config.APP_SESSION_SECRET);
  const provided = Buffer.from(providedSignature);
  const expected = Buffer.from(expectedSignature);
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return null;
  }

  try {
    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Partial<SessionClaims>;

    if (
      (claims.mode !== "managed" && claims.mode !== "byok") ||
      typeof claims.sessionId !== "string" ||
      typeof claims.expiresAt !== "number" ||
      claims.expiresAt <= now
    ) {
      return null;
    }

    if (
      claims.mode === "managed" &&
      (!isManagedAccessAvailable(config) ||
        !config.APP_PASSKEY ||
        claims.passkeyVersion !==
          passkeyVersion(config.APP_PASSKEY, config.APP_SESSION_SECRET))
    ) {
      return null;
    }

    return {
      mode: claims.mode,
      sessionId: claims.sessionId,
      scopeId:
        claims.mode === "managed" ? "managed" : `byok:${claims.sessionId}`,
      expiresAt: new Date(claims.expiresAt),
    };
  } catch {
    return null;
  }
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;

  for (const part of header.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (rawName === name) return decodeURIComponent(rawValue.join("="));
  }

  return undefined;
}

export function readAccessContext(
  request: Request,
  config: AppConfig,
): AccessContext | null {
  const token = readCookie(request, SESSION_COOKIE);
  return token ? verifySessionToken(token, config) : null;
}

export function setSessionCookie(
  response: Response,
  token: string,
  config: AppConfig,
): void {
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: config.NODE_ENV === "production",
    maxAge: config.SESSION_TTL_HOURS * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearSessionCookie(
  response: Response,
  config: AppConfig,
): void {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: "strict",
    secure: config.NODE_ENV === "production",
    path: "/",
  });
}
