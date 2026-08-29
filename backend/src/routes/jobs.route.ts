import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAccess, requireTrustedOrigin } from "../auth/middleware";
import { getJob, getJobs, searchJob } from "../controllers/job.controller";

export const jobRouter = Router();

const jobCreationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Search limit reached. Try again later." },
});

jobRouter.use(requireAccess);
jobRouter.post("/search", jobCreationLimiter, requireTrustedOrigin, searchJob);
jobRouter.get("/", getJobs);
jobRouter.get("/:jobId", getJob);
