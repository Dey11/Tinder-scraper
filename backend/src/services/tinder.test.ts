import { describe, expect, it } from "vitest";
import type { ProviderCredentials } from "../types/schema";
import { createTinderHeaders } from "./tinder";

const credentials: ProviderCredentials = {
  tinderAuthToken: "tinder-token",
  tinderPersistentDeviceId: "00000000-0000-4000-8000-000000000001",
  tinderClientVersion: "7.31.0",
  mapboxAccessToken: "mapbox-token",
  replicateApiToken: "replicate-token",
  pineconeApiKey: "pinecone-token",
  pineconeIndexName: "face-embeddings",
  cloudflareAccountId: "cloudflare-account",
  cloudflareAccessKeyId: "cloudflare-access-key",
  cloudflareSecretAccessKey: "cloudflare-secret-key",
  cloudflareBucket: "faces",
};

describe("Tinder request headers", () => {
  it("sends the persistent device ID required by current web API requests", () => {
    expect(createTinderHeaders(credentials)).toMatchObject({
      "persistent-device-id": credentials.tinderPersistentDeviceId,
      "tinder-version": credentials.tinderClientVersion,
      "x-auth-token": credentials.tinderAuthToken,
    });
  });
});
