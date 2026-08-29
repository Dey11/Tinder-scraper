import { describe, expect, it } from "vitest";
import { cacheJobResult, getCachedJobResult } from "./job-result-cache";

describe("ephemeral job results", () => {
  it("returns a result only before its expiry", () => {
    cacheJobResult("job-1", { signedUrl: "temporary" }, 2_000);
    expect(getCachedJobResult("job-1", 1_000)).toEqual({
      signedUrl: "temporary",
    });
    expect(getCachedJobResult("job-1", 2_000)).toBeNull();
  });
});
