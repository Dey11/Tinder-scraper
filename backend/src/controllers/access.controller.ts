import type { Request, Response } from "express";
import { z } from "zod";
import { getConfig, isManagedAccessAvailable } from "../config";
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
  const managedPasskey = config.APP_PASSKEY;
  const parsed = passkeyRequestSchema.safeParse(request.body);

  if (!isManagedAccessAvailable(config) || !managedPasskey) {
    response
      .status(503)
      .json({ message: "Managed interview access is not available" });
    return;
  }

  if (!parsed.success) {
    response.status(400).json({ message: "Enter the interview passkey" });
    return;
  }

  if (!passkeysMatch(parsed.data.passkey, managedPasskey)) {
    response.status(401).json({ message: "The passkey is not valid" });
    return;
  }

  const session = createSessionToken("managed", config);
  setSessionCookie(response, session.token, config);
  response.status(201).json({
    authenticated: true,
    mode: session.context.mode,
    expiresAt: session.context.expiresAt,
    managedAccessAvailable: true,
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
    managedAccessAvailable: isManagedAccessAvailable(config),
  });
}

export function getSession(request: Request, response: Response): void {
  const config = getConfig();
  const managedAccessAvailable = isManagedAccessAvailable(config);
  const access = readAccessContext(request, config);
  if (!access) {
    response.status(200).json({
      authenticated: false,
      managedAccessAvailable,
    });
    return;
  }

  response.status(200).json({
    authenticated: true,
    mode: access.mode,
    expiresAt: access.expiresAt,
    managedAccessAvailable,
  });
}

export function deleteSession(_request: Request, response: Response): void {
  clearSessionCookie(response, getConfig());
  response.status(204).send();
}
