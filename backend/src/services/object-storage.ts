import axios from "axios";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { ProviderCredentials } from "../types/schema";

function createR2Client(credentials: ProviderCredentials): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${credentials.cloudflareAccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: credentials.cloudflareAccessKeyId,
      secretAccessKey: credentials.cloudflareSecretAccessKey,
    },
  });
}

export async function processAndStoreImage(
  imageUrl: string,
  filename: string,
  userId: string,
  scopeId: string,
  credentials: ProviderCredentials,
): Promise<string> {
  const response = await axios.get<ArrayBuffer>(imageUrl, {
    responseType: "arraybuffer",
    maxContentLength: 10 * 1024 * 1024,
    timeout: 20_000,
  });
  const buffer = Buffer.from(response.data);
  const responseContentType = response.headers["content-type"];
  const key = `scopes/${encodeURIComponent(scopeId)}/faces/${userId}/${filename}.jpg`;

  await createR2Client(credentials).send(
    new PutObjectCommand({
      Bucket: credentials.cloudflareBucket,
      Key: key,
      Body: buffer,
      ContentType:
        typeof responseContentType === "string"
          ? responseContentType
          : "image/jpeg",
    }),
  );

  return key;
}

export function createSignedImageUrl(
  objectKey: string,
  credentials: ProviderCredentials,
  expiresInSeconds: number,
): Promise<string> {
  return getSignedUrl(
    createR2Client(credentials),
    new GetObjectCommand({
      Bucket: credentials.cloudflareBucket,
      Key: objectKey,
    }),
    { expiresIn: Math.min(expiresInSeconds, 7 * 24 * 60 * 60) },
  );
}
