import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  createByokSession,
  createManagedSession,
  deleteSession,
  getSession,
} from "../controllers/access.controller";
import { requireTrustedOrigin } from "../auth/middleware";

export const accessRouter = Router();

const accessLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many access attempts. Try again later." },
});

accessRouter.get("/session", getSession);
accessRouter.post(
  "/passkey",
  accessLimiter,
  requireTrustedOrigin,
  createManagedSession,
);
accessRouter.post(
  "/byok",
  accessLimiter,
  requireTrustedOrigin,
  createByokSession,
);
accessRouter.post("/logout", requireTrustedOrigin, deleteSession);
