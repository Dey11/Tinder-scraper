type CachedJobResult = {
  expiresAt: number;
  value: unknown;
};

const resultCache = new Map<string, CachedJobResult>();
const MAX_CACHED_RESULTS = 100;

/** Keeps signed result URLs in memory so BYOK credential material never enters PostgreSQL. */
export function cacheJobResult(
  jobId: string,
  value: unknown,
  expiresAt: number,
): void {
  const now = Date.now();
  for (const [cachedJobId, cached] of resultCache) {
    if (cached.expiresAt <= now) resultCache.delete(cachedJobId);
  }
  while (resultCache.size >= MAX_CACHED_RESULTS) {
    const oldestJobId = resultCache.keys().next().value as string | undefined;
    if (!oldestJobId) break;
    resultCache.delete(oldestJobId);
  }
  resultCache.set(jobId, { expiresAt, value });
}

export function getCachedJobResult(jobId: string, now = Date.now()): unknown {
  const cached = resultCache.get(jobId);
  if (!cached) return null;
  if (cached.expiresAt <= now) {
    resultCache.delete(jobId);
    return null;
  }
  return cached.value;
}
