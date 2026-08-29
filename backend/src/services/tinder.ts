import axios from "axios";
import { createEmbeddingEntry } from "../repository/embedding.repository";
import { getProfileById, saveProfile } from "../repository/profile.repository";
import type { ProviderCredentials } from "../types/schema";
import { getEmbedding } from "./embedding";
import { createSignedImageUrl, processAndStoreImage } from "./object-storage";
import { storeFaceEmbedding } from "./pinecone";

type TinderRecommendation = {
  s_number?: string;
  user: {
    _id: string;
    bio?: string;
    birth_date: string;
    name: string;
    photos?: Array<{ url: string }>;
  };
};

type TinderRecommendationResponse = {
  data?: { results?: TinderRecommendation[] };
};

export function createTinderHeaders(credentials: ProviderCredentials) {
  return {
    accept: "application/json",
    origin: "https://tinder.com",
    referer: "https://tinder.com/",
    "support-short-video": "1",
    "persistent-device-id": credentials.tinderPersistentDeviceId,
    "tinder-version": credentials.tinderClientVersion,
    "x-auth-token": credentials.tinderAuthToken,
    "x-supported-image-formats": "webp,jpeg",
  };
}

export async function getTinderMatches(
  locationId: string,
  jobId: string,
  scopeId: string,
  expiresAt: Date | undefined,
  credentials: ProviderCredentials,
): Promise<number> {
  const response = await axios.get<TinderRecommendationResponse>(
    "https://api.gotinder.com/v2/recs/core?locale=en",
    {
      headers: createTinderHeaders(credentials),
      timeout: 20_000,
    },
  );
  const matches = response.data.data?.results ?? [];

  for (const recommendation of matches) {
    const {
      _id,
      bio = "",
      birth_date,
      name,
      photos = [],
    } = recommendation.user;
    if (await getProfileById(scopeId, _id)) continue;

    await saveProfile({
      _id,
      s_number: recommendation.s_number,
      bio,
      birth_date: new Date(birth_date),
      name,
      photos: [],
      locationId,
      searchLogId: jobId,
      scopeId,
      expiresAt,
    });

    const storedPhotoUrls: string[] = [];
    for (const [index, photo] of photos.entries()) {
      const vectorId = `${_id}-${index}`;
      const objectKey = await processAndStoreImage(
        photo.url,
        vectorId,
        _id,
        scopeId,
        credentials,
      );
      storedPhotoUrls.push(objectKey);
      const replicateImageUrl = await createSignedImageUrl(
        objectKey,
        credentials,
        15 * 60,
      );
      const embedding = await getEmbedding(
        replicateImageUrl,
        credentials.replicateApiToken,
      );

      await storeFaceEmbedding(
        vectorId,
        embedding,
        {
          name,
          location: locationId,
          age: new Date().getFullYear() - new Date(birth_date).getFullYear(),
          objectKey,
        },
        scopeId,
        credentials,
      );
      await createEmbeddingEntry(scopeId, _id, vectorId, expiresAt);
    }

    await saveProfile({
      _id,
      s_number: recommendation.s_number,
      bio,
      birth_date: new Date(birth_date),
      name,
      photos: storedPhotoUrls,
      locationId,
      searchLogId: jobId,
      scopeId,
      expiresAt,
    });
  }

  return matches.length;
}

export async function changeTinderLocation(
  lat: number,
  lon: number,
  credentials: ProviderCredentials,
): Promise<void> {
  await axios.post(
    "https://api.gotinder.com/v2/meta?locale=en",
    { lat, lon },
    { headers: createTinderHeaders(credentials), timeout: 20_000 },
  );
}
