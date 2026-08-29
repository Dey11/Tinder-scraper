CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "AccessMode" AS ENUM ('MANAGED', 'BYOK');
CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "tinderId" TEXT NOT NULL,
    "s_Id" TEXT,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "bio" TEXT NOT NULL,
    "photoUrls" TEXT[],
    "expiresAt" TIMESTAMP(3),
    "locationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchLogId" TEXT,
    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "radiusKm" INTEGER NOT NULL DEFAULT 200,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),
    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Embedding" (
    "id" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "tinderId" TEXT NOT NULL,
    "vectorId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Embedding_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SearchLog" (
    "id" TEXT NOT NULL,
    "searchedName" TEXT NOT NULL,
    "searchedImage" TEXT,
    "results" JSONB NOT NULL,
    "profilesScraped" INTEGER NOT NULL DEFAULT 0,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "location" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "accessMode" "AccessMode" NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SearchLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Profile_expiresAt_idx" ON "Profile"("expiresAt");
CREATE UNIQUE INDEX "Profile_scopeId_tinderId_key" ON "Profile"("scopeId", "tinderId");
CREATE UNIQUE INDEX "Profile_scopeId_s_Id_key" ON "Profile"("scopeId", "s_Id");
CREATE INDEX "Location_scopeId_updatedAt_idx" ON "Location"("scopeId", "updatedAt");
CREATE INDEX "Location_expiresAt_idx" ON "Location"("expiresAt");
CREATE INDEX "Embedding_expiresAt_idx" ON "Embedding"("expiresAt");
CREATE UNIQUE INDEX "Embedding_scopeId_vectorId_key" ON "Embedding"("scopeId", "vectorId");
CREATE INDEX "SearchLog_sessionId_createdAt_idx" ON "SearchLog"("sessionId", "createdAt");
CREATE INDEX "SearchLog_expiresAt_idx" ON "SearchLog"("expiresAt");

ALTER TABLE "Profile" ADD CONSTRAINT "Profile_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_searchLogId_fkey" FOREIGN KEY ("searchLogId") REFERENCES "SearchLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Embedding" ADD CONSTRAINT "Embedding_scopeId_tinderId_fkey" FOREIGN KEY ("scopeId", "tinderId") REFERENCES "Profile"("scopeId", "tinderId") ON DELETE CASCADE ON UPDATE CASCADE;
