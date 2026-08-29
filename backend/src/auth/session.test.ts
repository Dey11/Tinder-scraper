import { describe, expect, it } from "vitest";
import type { AppConfig } from "../config";
import {
  createSessionToken,
  passkeysMatch,
  verifySessionToken,
} from "./session";

const baseConfig: AppConfig = {
  NODE_ENV: "test",
  PORT: 3000,
  DATABASE_URL: "postgresql://test",
  FRONTEND_ORIGIN: "http://localhost:3001",
  APP_SESSION_SECRET: "a-session-secret-that-is-longer-than-32-characters",
  APP_PASSKEY: "interview-passkey",
  MANAGED_ACCESS_ENABLED: true,
  SESSION_TTL_HOURS: 8,
  BYOK_RETENTION_HOURS: 24,
  BYOK_CLEANUP_INTERVAL_MINUTES: 60,
  TINDER_CLIENT_VERSION: "7.31.0",
  TINDER_AUTH_TOKEN: "tinder-token",
  TINDER_PERSISTENT_DEVICE_ID: "00000000-0000-4000-8000-000000000001",
  MAPBOX_ACCESS_TOKEN: "mapbox-token",
  REPLICATE_API_TOKEN: "replicate-token",
  PINECONE_API_KEY: "pinecone-token",
  PINECONE_INDEX_NAME: "face-embeddings",
  CLOUDFLARE_ACCOUNT_ID: "cloudflare-account",
  CLOUDFLARE_ACCESS_KEY_ID: "cloudflare-access-key",
  CLOUDFLARE_SECRET_ACCESS_KEY: "cloudflare-secret-key",
  CLOUDFLARE_R2_BUCKET: "faces",
};

describe("signed application sessions", () => {
  it("round-trips a managed session", () => {
    const created = createSessionToken("managed", baseConfig, 1_000);
    expect(verifySessionToken(created.token, baseConfig, 2_000)).toMatchObject({
      mode: "managed",
      sessionId: created.context.sessionId,
      scopeId: "managed",
    });
  });

  it("invalidates managed sessions when the passkey rotates", () => {
    const created = createSessionToken("managed", baseConfig, 1_000);
    expect(
      verifySessionToken(
        created.token,
        { ...baseConfig, APP_PASSKEY: "replacement-passkey" },
        2_000,
      ),
    ).toBeNull();
  });

  it("invalidates managed sessions when managed access is disabled", () => {
    const created = createSessionToken("managed", baseConfig, 1_000);
    expect(
      verifySessionToken(
        created.token,
        { ...baseConfig, MANAGED_ACCESS_ENABLED: false },
        2_000,
      ),
    ).toBeNull();
  });

  it("rejects expired and tampered sessions", () => {
    const created = createSessionToken("byok", baseConfig, 1_000);
    const expiresAt = 1_000 + 8 * 60 * 60 * 1000;
    expect(verifySessionToken(created.token, baseConfig, expiresAt)).toBeNull();
    expect(
      verifySessionToken(`${created.token}x`, baseConfig, 2_000),
    ).toBeNull();
  });

  it("compares passkeys without a length-dependent early return", () => {
    expect(passkeysMatch("correct horse", "correct horse")).toBe(true);
    expect(passkeysMatch("short", "a much longer value")).toBe(false);
  });
});
