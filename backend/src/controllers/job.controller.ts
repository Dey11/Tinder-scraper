import type { Request, Response } from "express";
import type { AccessLocals } from "../auth/middleware";
import { getManagedProviderCredentials } from "../config";
import {
  deleteExpiredByokData,
  getAllJobs,
  getJobStatus,
} from "../repository/search.repository";
import { startSearchJob } from "../services/job.service";
import { getCachedJobResult } from "../services/job-result-cache";
import {
  jobInputSchema,
  providerCredentialsSchema,
  searchRequestSchema,
} from "../types/schema";

export async function searchJob(
  request: Request,
  response: Response<unknown, AccessLocals>,
): Promise<void> {
  const parsed = searchRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      message: "The search request is incomplete",
      fields: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { credentials: suppliedCredentials, ...rawInput } = parsed.data;
  const input = jobInputSchema.parse(rawInput);

  const parsedCredentials = (() => {
    if (response.locals.access.mode === "managed") {
      try {
        return getManagedProviderCredentials();
      } catch {
        return null;
      }
    }
    const result = providerCredentialsSchema.safeParse(suppliedCredentials);
    return result.success ? result.data : null;
  })();

  if (!parsedCredentials) {
    response
      .status(response.locals.access.mode === "managed" ? 503 : 400)
      .json({
        message:
          response.locals.access.mode === "managed"
            ? "Managed provider credentials are not configured"
            : "Complete every provider credential",
      });
    return;
  }

  try {
    const job = await startSearchJob(
      input,
      response.locals.access,
      parsedCredentials,
    );

    response.status(202).json({
      jobId: job.id,
      status: job.status,
      message: "Search started",
    });
  } catch {
    response.status(500).json({ message: "The search could not be created" });
  }
}

export async function getJob(
  request: Request,
  response: Response<unknown, AccessLocals>,
): Promise<void> {
  const jobId = request.params.jobId;
  if (typeof jobId !== "string" || !jobId) {
    response.status(400).json({ message: "Job ID is required" });
    return;
  }

  const job = await getJobStatus(jobId, response.locals.access.sessionId);
  if (!job) {
    response.status(404).json({ message: "Job not found" });
    return;
  }

  let results: unknown = null;
  if (job.status === "COMPLETED") {
    results = getCachedJobResult(job.id);
  }

  response.status(200).json({
    id: job.id,
    status: job.status,
    searchedName: job.searchedName,
    location: job.location,
    profilesScraped: job.Profile.length,
    results,
    error:
      job.error ??
      (job.status === "COMPLETED" && !results
        ? "Result links are no longer available after an application restart or session expiry"
        : null),
    createdAt: job.createdAt,
  });
}

export async function getJobs(
  _request: Request,
  response: Response<unknown, AccessLocals>,
): Promise<void> {
  await deleteExpiredByokData();
  const jobs = await getAllJobs(response.locals.access.sessionId);
  response.status(200).json(jobs);
}
