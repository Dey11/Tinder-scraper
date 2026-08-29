export const PROVIDER_CREDENTIALS_STORAGE_KEY =
  "tinder-profile-search.credentials.v2";
const LEGACY_PROVIDER_CREDENTIALS_STORAGE_KEY =
  "tinder-profile-search.credentials.v1";

export type ProviderCredentials = {
  tinderAuthToken: string;
  tinderPersistentDeviceId: string;
  tinderClientVersion: string;
  mapboxAccessToken: string;
  replicateApiToken: string;
  pineconeApiKey: string;
  pineconeIndexName: string;
  cloudflareAccountId: string;
  cloudflareAccessKeyId: string;
  cloudflareSecretAccessKey: string;
  cloudflareBucket: string;
};

export const emptyProviderCredentials: ProviderCredentials = {
  tinderAuthToken: "",
  tinderPersistentDeviceId: "",
  tinderClientVersion: "7.31.0",
  mapboxAccessToken: "",
  replicateApiToken: "",
  pineconeApiKey: "",
  pineconeIndexName: "face-embeddings",
  cloudflareAccountId: "",
  cloudflareAccessKeyId: "",
  cloudflareSecretAccessKey: "",
  cloudflareBucket: "faces",
};

function isCredentials(value: unknown): value is ProviderCredentials {
  if (!value || typeof value !== "object") return false;
  return Object.keys(emptyProviderCredentials).every(
    (key) =>
      typeof (value as Record<string, unknown>)[key] === "string" &&
      Boolean((value as Record<string, string>)[key].trim()),
  );
}

export function loadProviderCredentials(): ProviderCredentials | null {
  try {
    const value = window.localStorage.getItem(PROVIDER_CREDENTIALS_STORAGE_KEY);
    if (!value) return null;
    const parsed: unknown = JSON.parse(value);
    return isCredentials(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveProviderCredentials(
  credentials: ProviderCredentials,
): void {
  window.localStorage.removeItem(LEGACY_PROVIDER_CREDENTIALS_STORAGE_KEY);
  window.localStorage.setItem(
    PROVIDER_CREDENTIALS_STORAGE_KEY,
    JSON.stringify(credentials),
  );
}

export function forgetProviderCredentials(): void {
  window.localStorage.removeItem(LEGACY_PROVIDER_CREDENTIALS_STORAGE_KEY);
  window.localStorage.removeItem(PROVIDER_CREDENTIALS_STORAGE_KEY);
}
