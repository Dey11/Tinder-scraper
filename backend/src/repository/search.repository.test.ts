import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  searchLog: { deleteMany: vi.fn() },
  location: { deleteMany: vi.fn() },
}));

vi.mock("../lib/prisma", () => ({ prisma: prismaMock }));

import { deleteExpiredByokData } from "./search.repository";

describe("expired BYOK data cleanup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.searchLog.deleteMany.mockResolvedValue({ count: 3 });
    prismaMock.location.deleteMany.mockResolvedValue({ count: 2 });
  });

  it("deletes only expired BYOK records and scopes", async () => {
    const now = new Date("2026-08-29T12:00:00.000Z");

    await expect(deleteExpiredByokData(now)).resolves.toEqual({
      searchLogs: 3,
      locations: 2,
    });
    expect(prismaMock.searchLog.deleteMany).toHaveBeenCalledWith({
      where: { accessMode: "BYOK", expiresAt: { lte: now } },
    });
    expect(prismaMock.location.deleteMany).toHaveBeenCalledWith({
      where: {
        scopeId: { startsWith: "byok:" },
        expiresAt: { lte: now },
      },
    });
    expect(
      prismaMock.searchLog.deleteMany.mock.invocationCallOrder[0],
    ).toBeLessThan(prismaMock.location.deleteMany.mock.invocationCallOrder[0]);
  });
});
