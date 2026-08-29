import { createHash } from "node:crypto";

const accountQueues = new Map<string, Promise<void>>();

/** Serializes location mutation and recommendation reads for each Tinder token. */
export async function withTinderAccountLock<T>(
  tinderAuthToken: string,
  operation: () => Promise<T>,
): Promise<T> {
  const key = createHash("sha256").update(tinderAuthToken).digest("base64url");
  const previous = accountQueues.get(key) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = previous.then(() => current);
  accountQueues.set(key, queued);

  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (accountQueues.get(key) === queued) accountQueues.delete(key);
  }
}
