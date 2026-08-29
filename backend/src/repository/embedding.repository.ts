import { prisma } from "../lib/prisma";

export async function createEmbeddingEntry(
  scopeId: string,
  tinderId: string,
  vectorId: string,
  expiresAt?: Date,
): Promise<void> {
  await prisma.embedding.create({
    data: { scopeId, tinderId, vectorId, expiresAt },
  });
}
