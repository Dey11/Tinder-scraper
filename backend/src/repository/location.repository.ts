import { prisma } from "../lib/prisma";
import { GeoLocation } from "../types";

export async function createLocationEntry(
  { lat, lon, name }: GeoLocation,
  scopeId: string,
  expiresAt?: Date,
): Promise<string> {
  const location = await prisma.location.create({
    data: { latitude: lat, longitude: lon, name, scopeId, expiresAt },
  });
  return location.id;
}

export async function getRecentIndexedLocs(
  scopeId: string,
): Promise<GeoLocation[]> {
  const locations = await prisma.location.findMany({
    where: {
      scopeId,
      updatedAt: {
        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
    },
  });
  return locations.map((location) => ({
    lat: location.latitude,
    lon: location.longitude,
    name: location.name,
    id: location.id,
  }));
}
