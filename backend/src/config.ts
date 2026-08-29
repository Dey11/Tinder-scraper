import { z } from "zod";
import {
  providerCredentialsSchema,
  type ProviderCredentials,
} from "./types/schema";

const optionalEnvironmentString = (minimumLength = 1) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().min(minimumLength).optional(),
  );

const environmentBoolean = z.union([
  z.boolean(),
  z.enum(["true", "false"]).transform((value) => value === "true"),
]);

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:3001"),
  APP_SESSION_SECRET: z
    .string()
    .min(32, "APP_SESSION_SECRET must contain at least 32 characters"),
  APP_PASSKEY: optionalEnvironmentString(8),
  MANAGED_ACCESS_ENABLED: environmentBoolean.default(true),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(8),
  BYOK_RETENTION_HOURS: z.coerce.number().positive().default(24),
  BYOK_CLEANUP_INTERVAL_MINUTES: z.coerce.number().int().positive().default(60),
  TINDER_CLIENT_VERSION: z.string().min(1).default("7.31.0"),
  TINDER_AUTH_TOKEN: optionalEnvironmentString(),
  TINDER_PERSISTENT_DEVICE_ID: optionalEnvironmentString(),
  MAPBOX_ACCESS_TOKEN: optionalEnvironmentString(),
  REPLICATE_API_TOKEN: optionalEnvironmentString(),
  PINECONE_API_KEY: optionalEnvironmentString(),
  PINECONE_INDEX_NAME: optionalEnvironmentString(),
  CLOUDFLARE_ACCOUNT_ID: optionalEnvironmentString(),
  CLOUDFLARE_ACCESS_KEY_ID: optionalEnvironmentString(),
  CLOUDFLARE_SECRET_ACCESS_KEY: optionalEnvironmentString(),
  CLOUDFLARE_R2_BUCKET: optionalEnvironmentString(),
});

export type AppConfig = z.infer<typeof environmentSchema>;

let cachedConfig: AppConfig | undefined;

export function loadConfig(environment: NodeJS.ProcessEnv): AppConfig {
  return environmentSchema.parse(environment);
}

export function getConfig(): AppConfig {
  cachedConfig ??= loadConfig(process.env);
  return cachedConfig;
}

function managedProviderInput(config: AppConfig) {
  return {
    tinderAuthToken: config.TINDER_AUTH_TOKEN,
    tinderPersistentDeviceId: config.TINDER_PERSISTENT_DEVICE_ID,
    tinderClientVersion: config.TINDER_CLIENT_VERSION,
    mapboxAccessToken: config.MAPBOX_ACCESS_TOKEN,
    replicateApiToken: config.REPLICATE_API_TOKEN,
    pineconeApiKey: config.PINECONE_API_KEY,
    pineconeIndexName: config.PINECONE_INDEX_NAME,
    cloudflareAccountId: config.CLOUDFLARE_ACCOUNT_ID,
    cloudflareAccessKeyId: config.CLOUDFLARE_ACCESS_KEY_ID,
    cloudflareSecretAccessKey: config.CLOUDFLARE_SECRET_ACCESS_KEY,
    cloudflareBucket: config.CLOUDFLARE_R2_BUCKET,
  };
}

/** Managed access is available only when explicitly enabled and fully configured. */
export function isManagedAccessAvailable(config = getConfig()): boolean {
  return (
    config.MANAGED_ACCESS_ENABLED &&
    Boolean(config.APP_PASSKEY) &&
    providerCredentialsSchema.safeParse(managedProviderInput(config)).success
  );
}

/** Returns managed provider credentials only when the deployment is fully configured. */
export function getManagedProviderCredentials(
  config = getConfig(),
): ProviderCredentials {
  return providerCredentialsSchema.parse(managedProviderInput(config));
}
