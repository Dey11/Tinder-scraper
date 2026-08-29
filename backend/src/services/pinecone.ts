import {
  Pinecone,
  type RecordMetadata,
  type ScoredPineconeRecord,
} from "@pinecone-database/pinecone";
import type { ProviderCredentials } from "../types/schema";

function scopedIndex(credentials: ProviderCredentials, scopeId: string) {
  const pinecone = new Pinecone({ apiKey: credentials.pineconeApiKey });
  return pinecone.index(credentials.pineconeIndexName).namespace(scopeId);
}

export async function storeFaceEmbedding(
  id: string,
  vector: number[],
  metadata: { name: string; location: string; age: number; objectKey: string },
  scopeId: string,
  credentials: ProviderCredentials,
): Promise<void> {
  await scopedIndex(credentials, scopeId).upsert([
    { id, values: vector, metadata },
  ]);
}

export async function searchInPinecone(
  vector: number[],
  locationId: string,
  scopeId: string,
  credentials: ProviderCredentials,
): Promise<ScoredPineconeRecord<RecordMetadata>[]> {
  const { matches } = await scopedIndex(credentials, scopeId).query({
    topK: 5,
    vector,
    includeMetadata: true,
    filter: { location: { $eq: locationId } },
  });
  return matches;
}
