import type { NextFunction, Request, Response } from "express";
import { getConfig } from "../config";
import { readAccessContext, type AccessContext } from "./session";

export type AccessLocals = {
  access: AccessContext;
};

export function requireAccess(
  request: Request,
  response: Response<unknown, AccessLocals>,
  next: NextFunction,
): void {
  const access = readAccessContext(request, getConfig());
  if (!access) {
    response
      .status(401)
      .json({ message: "A valid application session is required" });
    return;
  }

  response.locals.access = access;
  next();
}

/** SameSite cookies are reinforced with an exact Origin check on mutations. */
export function requireTrustedOrigin(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const config = getConfig();
  const origin = request.headers.origin;

  if (origin === config.FRONTEND_ORIGIN) {
    next();
    return;
  }

  if (!origin && config.NODE_ENV !== "production") {
    next();
    return;
  }

  response.status(403).json({ message: "Request origin is not allowed" });
}
