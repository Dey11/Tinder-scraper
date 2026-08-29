import { describe, expect, it } from "vitest";
import { jobInputSchema, providerCredentialsSchema } from "./schema";

const credentials = {
  tinderAuthToken: "tinder",
  tinderPersistentDeviceId: "00000000-0000-4000-8000-000000000001",
  tinderClientVersion: "7.31.0",
  mapboxAccessToken: "mapbox",
  replicateApiToken: "replicate",
  pineconeApiKey: "pinecone",
  pineconeIndexName: "face-embeddings",
  cloudflareAccountId: "account",
  cloudflareAccessKeyId: "access",
  cloudflareSecretAccessKey: "secret",
  cloudflareBucket: "faces",
};

describe("request boundaries", () => {
  it("accepts one complete provider credential set", () => {
    expect(providerCredentialsSchema.parse(credentials)).toEqual(credentials);
  });

  it("rejects a partial provider credential set", () => {
    const { replicateApiToken: _missing, ...partial } = credentials;
    expect(providerCredentialsSchema.safeParse(partial).success).toBe(false);
  });

  it("rejects a malformed Tinder device ID", () => {
    expect(
      providerCredentialsSchema.safeParse({
        ...credentials,
        tinderPersistentDeviceId: "not-a-device-id",
      }).success,
    ).toBe(false);
  });

  it("requires one valid search image URL", () => {
    expect(
      jobInputSchema.safeParse({
        name: "Example",
        location: "London, UK",
        photos: [],
      }).success,
    ).toBe(false);
    expect(
      jobInputSchema.safeParse({
        name: "Example",
        location: "London, UK",
        photos: ["https://example.com/photo.jpg"],
      }).success,
    ).toBe(true);
  });
});
