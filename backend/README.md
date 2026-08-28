# Tinder Profile Search backend

This directory contains the Express API, job orchestration, external-service adapters, and Prisma data model for the profile indexer.

## Responsibilities

- create and report asynchronous search jobs;
- geocode free-text locations with Mapbox;
- decide whether a nearby location index is fresh enough to reuse;
- retrieve Tinder recommendations when a new index is needed;
- copy profile photos to Cloudflare R2;
- generate CLIP embeddings through Replicate;
- store and query vectors in Pinecone;
- persist locations, profiles, embeddings, jobs, and serialized results in PostgreSQL;
- fuzzy-match names with Fuse.js.

## Setup

```bash
cp .env.example .env
pnpm install --frozen-lockfile
docker compose up -d db
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec tsc
node dist/index.js
```

The API listens on `http://localhost:3000`. The `PORT` environment variable is currently unused because the port is hardcoded in `src/index.ts`.

There are no working package scripts for development, building, migration, or starting the service. The commands above invoke the installed tools directly and describe the repository as it exists today.

## Required external resources

### PostgreSQL

`DATABASE_URL` must point to a database where Prisma can create the schema in `prisma/schema.prisma`. The included Compose service is for local development only.

### Pinecone

The code expects an existing index with these fixed values:

- name: `face-embeddings`
- dimension: `768`
- metric: cosine similarity
- indexed metadata field used for filtering: `location`

An initialization helper exists in `src/services/pinecone.ts`, but its call is commented out. Provisioning is therefore external to the running application.

### Cloudflare R2

The code expects an existing bucket named `faces`. Objects are written below `faces/<tinder-id>/<image-id>.jpg`, and `CLOUDFLARE_PUBLIC_URL` must expose those objects to both the browser and Replicate.

### Replicate

The backend invokes a pinned version of `andreasjansson/clip-features` and expects a 768-dimensional embedding in its response.

### Mapbox

Every search performs forward geocoding through Mapbox's v6 geocoding API, including searches that eventually reuse an existing index.

### Tinder

The API uses `TINDER_AUTH_TOKEN` as an `X-Auth-Token` against Tinder's private web endpoints. There is no login, refresh, rotation, or expiry detection. On a new-location indexing run, the service changes the account's location and randomly likes or passes every recommendation it processes.

## API contract

### `POST /api/v1/search`

Accepted body:

```json
{
  "name": "Example",
  "location": "City, Country",
  "photos": ["https://example.com/photo.jpg"]
}
```

Successful response (`202`):

```json
{
  "jobId": "uuid",
  "status": "PENDING",
  "message": "Job started successfully"
}
```

The handler persists the job before starting unawaited work in the same Node.js process. It does not use a durable queue or worker.

### `GET /api/v1/:jobId`

Returns job metadata, the number of profiles associated with the indexing job, and results only when status is `COMPLETED`.

```json
{
  "id": "uuid",
  "status": "COMPLETED",
  "searchedName": "Example",
  "location": "City, Country",
  "profilesScraped": 18,
  "results": {
    "nameMatches": [],
    "imageMatches": []
  },
  "error": null,
  "createdAt": "ISO-8601 timestamp"
}
```

### `GET /api/v1/`

Returns all search jobs in reverse creation order. There is currently no pagination or access control.

## Job lifecycle

`PENDING` → `PROCESSING` → `COMPLETED` or `FAILED`

The location cache considers a location reusable when it was updated in the last seven days and is within 100 km of the requested coordinates. If more than one location qualifies, it uses the closest. Searches are scoped to the selected location's database ID.

Name matching returns Fuse.js results without an explicit threshold or limit. Image matching returns the top five vectors from Pinecone, filtered by location ID.

## Data model

- `SearchLog`: request, lifecycle state, serialized results, and error.
- `Location`: geocoded name and coordinates plus its profiles.
- `Profile`: Tinder identifier, display data, copied photo URLs, location, and optional search-job relationship.
- `Embedding`: link from a profile to its Pinecone vector ID.

`Profile.tinderId` is unique, so a profile already indexed under one location is skipped when encountered from another location. It is not associated with both locations.

## Current operational limits

- No authentication, authorization, rate limiting, request-size limit, or restrictive CORS policy.
- No durable worker, retry queue, concurrency control, cancellation, or stale-job recovery.
- No structured logging, metrics, health/readiness checks, or graceful shutdown.
- No input URL safety checks; the server fetches user-provided and upstream image URLs.
- No retention, deletion, consent, or data-subject workflow for stored profile data and images.
- No automated tests.
- The Compose PostgreSQL image is unpinned and its credentials are for development only.

Do not expose this API publicly until the decisions and blockers in [../docs/hosting-readiness.md](../docs/hosting-readiness.md) are resolved.
