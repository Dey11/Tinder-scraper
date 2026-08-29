import axios from "axios";
import type { AccessContext } from "../auth/session";
import { getConfig } from "../config";
import {
  checkLocationIndexed,
  fuzzySearch,
  getCoordinates,
} from "../lib/utils";
import { createLocationEntry } from "../repository/location.repository";
import { getAllProfilesByLocation } from "../repository/profile.repository";
import {
  createSearchJob,
  expiryForAccess,
  updateJobResults,
  updateJobStatus,
} from "../repository/search.repository";
import type { JobInput, ProviderCredentials } from "../types/schema";
import { getEmbedding } from "./embedding";
import { cacheJobResult } from "./job-result-cache";
import { createSignedImageUrl } from "./object-storage";
import { searchInPinecone } from "./pinecone";
import { withTinderAccountLock } from "./tinder-account-lock";
import { changeTinderLocation, getTinderMatches } from "./tinder";

export async function startSearchJob(
  input: JobInput,
  access: AccessContext,
  credentials: ProviderCredentials,
) {
  const config = getConfig();
  const job = await createSearchJob(input, access, config.BYOK_RETENTION_HOURS);

  void processJob(job.id, input, access, credentials).catch(() => undefined);
  return job;
}

function safeJobError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response
      ? `A provider request failed with status ${error.response.status}`
      : "A provider request could not be completed";
  }
  if (
    error instanceof Error &&
    [
      "Mapbox could not find that location",
      "Replicate did not return an image embedding",
    ].includes(error.message)
  ) {
    return error.message;
  }
  return "Search processing failed";
}

async function processJob(
  jobId: string,
  input: JobInput,
  access: AccessContext,
  credentials: ProviderCredentials,
): Promise<void> {
  try {
    await updateJobStatus(jobId, "PROCESSING");
    const { lat, lon } = await getCoordinates(
      input.location,
      credentials.mapboxAccessToken,
    );
    let locationId = await checkLocationIndexed(lat, lon, access.scopeId);
    const expiresAt = expiryForAccess(access, getConfig().BYOK_RETENTION_HOURS);

    if (!locationId) {
      locationId = await withTinderAccountLock(
        credentials.tinderAuthToken,
        async () => {
          await changeTinderLocation(lat, lon, credentials);
          const createdLocationId = await createLocationEntry(
            { lat, lon, name: input.location },
            access.scopeId,
            expiresAt,
          );
          await getTinderMatches(
            createdLocationId,
            jobId,
            access.scopeId,
            expiresAt,
            credentials,
          );
          return createdLocationId;
        },
      );
    }

    const profiles = await getAllProfilesByLocation(locationId, access.scopeId);
    const rawNameMatches = await fuzzySearch(profiles, input.name);
    const inputEmbedding = await getEmbedding(
      input.photos[0],
      credentials.replicateApiToken,
    );
    const rawImageMatches = await searchInPinecone(
      inputEmbedding,
      locationId,
      access.scopeId,
      credentials,
    );

    const resultUrlLifetime = getConfig().SESSION_TTL_HOURS * 60 * 60;
    const nameMatches = await Promise.all(
      rawNameMatches.map(async (match) => ({
        ...match,
        item: {
          ...match.item,
          photoUrls: await Promise.all(
            match.item.photoUrls.map((key) =>
              createSignedImageUrl(key, credentials, resultUrlLifetime),
            ),
          ),
        },
      })),
    );
    const imageMatches = await Promise.all(
      rawImageMatches.map(async (match) => {
        const objectKey = match.metadata?.objectKey;
        return {
          ...match,
          metadata: {
            ...match.metadata,
            imageUrl:
              typeof objectKey === "string"
                ? await createSignedImageUrl(
                    objectKey,
                    credentials,
                    resultUrlLifetime,
                  )
                : "",
          },
        };
      }),
    );

    cacheJobResult(
      jobId,
      { nameMatches, imageMatches },
      Date.now() + resultUrlLifetime * 1_000,
    );
    await updateJobResults(jobId, {
      nameMatches: rawNameMatches,
      imageMatches: rawImageMatches,
    });
  } catch (error) {
    await updateJobStatus(jobId, "FAILED", safeJobError(error));
    throw error;
  }
}
