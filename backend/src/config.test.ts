import { describe, expect, it } from "vitest";
import { isManagedAccessAvailable, loadConfig } from "./config";

const requiredEnvironment = {
  DATABASE_URL: "postgresql://test",
  APP_SESSION_SECRET: "a-session-secret-that-is-longer-than-32-characters",
};

describe("application configuration", () => {
  it("accepts an explicitly disabled BYOK-only deployment with empty managed values", () => {
    const config = loadConfig({
      ...requiredEnvironment,
      MANAGED_ACCESS_ENABLED: "false",
      APP_PASSKEY: "",
      TINDER_AUTH_TOKEN: "",
      TINDER_PERSISTENT_DEVICE_ID: "",
    });

    expect(config.MANAGED_ACCESS_ENABLED).toBe(false);
    expect(config.APP_PASSKEY).toBeUndefined();
    expect(config.TINDER_AUTH_TOKEN).toBeUndefined();
    expect(config.TINDER_PERSISTENT_DEVICE_ID).toBeUndefined();
    expect(isManagedAccessAvailable(config)).toBe(false);
  });

  it("requires the complete managed provider set before advertising access", () => {
    const config = loadConfig({
      ...requiredEnvironment,
      MANAGED_ACCESS_ENABLED: "true",
      APP_PASSKEY: "interview-passkey",
    });

    expect(isManagedAccessAvailable(config)).toBe(false);
  });
});
