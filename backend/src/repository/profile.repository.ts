import { prisma } from "../lib/prisma";
import { ProfileBasic, ProfileComplete, ProfileInput } from "../types";

export async function saveProfile(
  profile: ProfileInput,
): Promise<ProfileComplete> {
  const {
    _id,
    s_number,
    name,
    birth_date,
    bio,
    photos,
    locationId,
    scopeId,
    expiresAt,
  } = profile;

  return prisma.profile.upsert({
    where: { scopeId_tinderId: { scopeId, tinderId: _id } },
    update: {
      s_Id: s_number?.toString() || null,
      name,
      age: new Date().getFullYear() - new Date(birth_date).getFullYear(),
      bio,
      photoUrls: photos || [],
      locationId: locationId!,
      searchLogId: profile.searchLogId,
      expiresAt,
    },
    create: {
      scopeId,
      tinderId: _id,
      s_Id: s_number?.toString() || null,
      name,
      age: new Date().getFullYear() - new Date(birth_date).getFullYear(),
      bio,
      locationId: locationId!,
      photoUrls: photos || [],
      searchLogId: profile.searchLogId,
      expiresAt,
    },
  });
}

export async function getAllProfilesByLocation(
  locationId: string,
  scopeId: string,
): Promise<ProfileBasic[]> {
  return prisma.profile.findMany({
    where: { locationId, scopeId },
    select: {
      tinderId: true,
      s_Id: true,
      name: true,
      age: true,
      bio: true,
      photoUrls: true,
    },
  });
}

export async function getProfileById(
  scopeId: string,
  tinderId: string,
): Promise<boolean> {
  const profile = await prisma.profile.findUnique({
    where: { scopeId_tinderId: { scopeId, tinderId } },
  });

  return Boolean(profile);
}
