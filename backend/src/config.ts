import { z } from "zod";
import {
  providerCredentialsSchema,
  type ProviderCredentials,
} from "./types/schema";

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
  APP_PASSKEY: z.string().min(8).optional(),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(8),
  BYOK_RETENTION_HOURS: z.coerce.number().positive().default(24),
  BYOK_CLEANUP_INTERVAL_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(60),
  TINDER_CLIENT_VERSION: z.string().min(1).default("7.31.0"),
  TINDER_AUTH_TOKEN: z.string().min(1).optional(),
  MAPBOX_ACCESS_TOKEN: z.string().min(1).optional(),
  REPLICATE_API_TOKEN: z.string().min(1).optional(),
  PINECONE_API_KEY: z.string().min(1).optional(),
  PINECONE_INDEX_NAME: z.string().min(1).optional(),
  CLOUDFLARE_ACCOUNT_ID: z.string().min(1).optional(),
  CLOUDFLARE_ACCESS_KEY_ID: z.string().min(1).optional(),
  CLOUDFLARE_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  CLOUDFLARE_R2_BUCKET: z.string().min(1).optional(),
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

/** Returns managed provider credentials only when the deployment is fully configured. */
export function getManagedProviderCredentials(
  config = getConfig(),
): ProviderCredentials {
  return providerCredentialsSchema.parse({
    tinderAuthToken: config.TINDER_AUTH_TOKEN,
    tinderClientVersion: config.TINDER_CLIENT_VERSION,
    mapboxAccessToken: config.MAPBOX_ACCESS_TOKEN,
    replicateApiToken: config.REPLICATE_API_TOKEN,
    pineconeApiKey: config.PINECONE_API_KEY,
    pineconeIndexName: config.PINECONE_INDEX_NAME,
    cloudflareAccountId: config.CLOUDFLARE_ACCOUNT_ID,
    cloudflareAccessKeyId: config.CLOUDFLARE_ACCESS_KEY_ID,
    cloudflareSecretAccessKey: config.CLOUDFLARE_SECRET_ACCESS_KEY,
    cloudflareBucket: config.CLOUDFLARE_R2_BUCKET,
  });
}
