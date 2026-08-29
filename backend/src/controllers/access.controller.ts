import type { Request, Response } from "express";
import { z } from "zod";
import { getConfig } from "../config";
import {
  clearSessionCookie,
  createSessionToken,
  passkeysMatch,
  readAccessContext,
  setSessionCookie,
} from "../auth/session";

const passkeyRequestSchema = z.object({
  passkey: z.string().min(1).max(512),
});

export function createManagedSession(
  request: Request,
  response: Response,
): void {
  const config = getConfig();
  const parsed = passkeyRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ message: "Enter the interview passkey" });
    return;
  }

  if (!config.APP_PASSKEY) {
    response
      .status(503)
      .json({ message: "Managed interview access is not configured" });
    return;
  }

  if (!passkeysMatch(parsed.data.passkey, config.APP_PASSKEY)) {
    response.status(401).json({ message: "The passkey is not valid" });
    return;
  }

  const session = createSessionToken("managed", config);
  setSessionCookie(response, session.token, config);
  response.status(201).json({
    authenticated: true,
    mode: session.context.mode,
    expiresAt: session.context.expiresAt,
  });
}

export function createByokSession(_request: Request, response: Response): void {
  const config = getConfig();
  const session = createSessionToken("byok", config);
  setSessionCookie(response, session.token, config);
  response.status(201).json({
    authenticated: true,
    mode: session.context.mode,
    expiresAt: session.context.expiresAt,
    retentionHours: config.BYOK_RETENTION_HOURS,
  });
}

export function getSession(request: Request, response: Response): void {
  const access = readAccessContext(request, getConfig());
  if (!access) {
    response.status(200).json({ authenticated: false });
    return;
  }

  response.status(200).json({
    authenticated: true,
    mode: access.mode,
    expiresAt: access.expiresAt,
  });
}

export function deleteSession(_request: Request, response: Response): void {
  clearSessionCookie(response, getConfig());
  response.status(204).send();
}
