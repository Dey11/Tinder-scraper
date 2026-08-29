import { z } from "zod";

export const jobInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  age: z.number().int().min(18).max(100).optional(),
  location: z.string().trim().min(2).max(200),
  photos: z.array(z.string().url()).length(1),
});

export type JobInput = z.infer<typeof jobInputSchema>;

export const providerCredentialsSchema = z.object({
  tinderAuthToken: z.string().trim().min(1),
  tinderPersistentDeviceId: z.string().trim().uuid(),
  tinderClientVersion: z.string().trim().min(1).default("7.31.0"),
  mapboxAccessToken: z.string().trim().min(1),
  replicateApiToken: z.string().trim().min(1),
  pineconeApiKey: z.string().trim().min(1),
  pineconeIndexName: z.string().trim().min(1),
  cloudflareAccountId: z.string().trim().min(1),
  cloudflareAccessKeyId: z.string().trim().min(1),
  cloudflareSecretAccessKey: z.string().trim().min(1),
  cloudflareBucket: z.string().trim().min(1),
});

export type ProviderCredentials = z.infer<typeof providerCredentialsSchema>;

export const searchRequestSchema = jobInputSchema.extend({
  credentials: providerCredentialsSchema.optional(),
});
