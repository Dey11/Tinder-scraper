import type { FuseResult } from "fuse.js";
import { prisma } from "../lib/prisma";
import type { AccessContext } from "../auth/session";
import type { ProfileBasic } from "../types";
import type { JobInput } from "../types/schema";

export function expiryForAccess(
  access: AccessContext,
  retentionHours: number,
): Date | undefined {
  return access.mode === "byok"
    ? new Date(Date.now() + retentionHours * 60 * 60 * 1000)
    : undefined;
}

export async function createSearchJob(
  input: JobInput,
  access: AccessContext,
  retentionHours: number,
) {
  return prisma.searchLog.create({
    data: {
      searchedName: input.name,
      searchedImage: input.photos[0],
      status: "PENDING",
      results: {},
      location: input.location,
      sessionId: access.sessionId,
      scopeId: access.scopeId,
      accessMode: access.mode === "managed" ? "MANAGED" : "BYOK",
      expiresAt: expiryForAccess(access, retentionHours),
    },
  });
}

export function getJobStatus(jobId: string, sessionId: string) {
  return prisma.searchLog.findFirst({
    where: { id: jobId, sessionId },
    select: {
      id: true,
      searchedName: true,
      location: true,
      status: true,
      results: true,
      error: true,
      createdAt: true,
      Profile: { select: { id: true } },
    },
  });
}

export function updateJobStatus(
  jobId: string,
  status: "PROCESSING" | "COMPLETED" | "FAILED",
  error?: string,
) {
  return prisma.searchLog.update({
    where: { id: jobId },
    data: { status, error },
  });
}

export function updateJobResults(
  jobId: string,
  result: {
    nameMatches: FuseResult<ProfileBasic>[];
    imageMatches: unknown[];
  },
) {
  return prisma.searchLog.update({
    where: { id: jobId },
    data: {
      results: JSON.parse(JSON.stringify(result)),
      status: "COMPLETED",
    },
  });
}

export function getAllJobs(sessionId: string) {
  return prisma.searchLog.findMany({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      location: true,
      searchedName: true,
      status: true,
      createdAt: true,
    },
  });
}

export type ExpiredByokDeletion = {
  searchLogs: number;
  locations: number;
};

/** Removes expired PostgreSQL records. User-owned R2 and Pinecone data need user credentials to remove. */
export async function deleteExpiredByokData(
  now = new Date(),
): Promise<ExpiredByokDeletion> {
  const searchLogs = await prisma.searchLog.deleteMany({
    where: { accessMode: "BYOK", expiresAt: { lte: now } },
  });
  const locations = await prisma.location.deleteMany({
    where: {
      scopeId: { startsWith: "byok:" },
      expiresAt: { lte: now },
    },
  });

  return { searchLogs: searchLogs.count, locations: locations.count };
}
