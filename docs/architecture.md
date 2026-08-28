# Architecture and data flow

## System boundary

The repository contains two deployable applications and depends on six external systems:

```text
Browser
  │ create job / poll status
  ▼
Next.js frontend ─────────────► Express API
                                  ├── PostgreSQL (state and metadata)
                                  ├── Mapbox (location geocoding)
                                  ├── Tinder private API (location and recommendations)
                                  ├── Cloudflare R2 (copied profile photos)
                                  ├── Replicate (CLIP embeddings)
                                  └── Pinecone (vector index and similarity search)
```

The frontend is a browser client, not a backend-for-frontend. It calls the Express API directly. The Express process also performs all background indexing and search work; there is no separate worker or queue.

## Search sequence

1. `POST /api/v1/search` validates `name`, `location`, and `photos` with Zod.
2. The API inserts a `SearchLog` in `PENDING` state.
3. It starts `processJobAsync` without awaiting it and returns `202` with the job ID.
4. The background function marks the job `PROCESSING` and geocodes the location.
5. It loads locations updated within seven days and chooses the closest one within 100 km.
6. If there is no reusable location, it:
   - changes the Tinder account's location;
   - creates a `Location` row;
   - fetches one recommendations response;
   - skips profiles whose Tinder ID is already stored;
   - creates each new profile, then copies and embeds each photo;
   - writes each vector and its metadata to Pinecone;
   - updates the profile with its R2 photo URLs;
   - randomly likes or passes that Tinder recommendation after a one-to-four-second delay.
7. It loads every profile associated with the chosen location and fuzzy-searches names.
8. It embeds the submitted photo URL and queries Pinecone for five matches in that location.
9. It serializes both result sets into `SearchLog.results` and marks the job `COMPLETED`.
10. Any caught workflow error marks the job `FAILED`; the function then rethrows it.

The frontend polls the job route every five seconds. It stops after `COMPLETED`, `FAILED`, or a fetch error.

## Code boundaries

### Frontend

- `src/app/page.tsx`: search-page composition.
- `src/components/search/SearchForm.tsx`: form state, validation, API submission, and redirect.
- `src/app/results/[id]/page.tsx`: job polling and result-page state.
- `src/components/results/`: status and result presentation.
- `src/components/ui/`: shared local primitives.

### Backend

- `src/index.ts`: Express construction, middleware, route mounting, and process startup.
- `src/routes/` and `src/controllers/`: HTTP transport boundary.
- `src/services/job.service.ts`: use-case orchestration.
- `src/services/tinder.ts`: Tinder adapter and profile-ingestion loop.
- `src/services/embedding.ts`, `pinecone.ts`, and `object-storage.ts`: external model, vector, and object-storage adapters.
- `src/repository/`: persistence operations through Prisma.
- `src/lib/utils.ts`: geocoding, location proximity, delay, and fuzzy matching.
- `src/types/schema.ts`: runtime request validation.

## Data ownership

PostgreSQL is the job and metadata system of record. R2 owns copied image objects. Pinecone owns vectors and duplicates enough metadata to render an image match (`name`, `age`, `imageUrl`, and location ID).

The cross-system identifiers are:

| Identifier | Origin | Used by |
| --- | --- | --- |
| `SearchLog.id` | PostgreSQL UUID | polling URL and profile ingestion tracking |
| `Location.id` | PostgreSQL UUID | profile relation and Pinecone location filter |
| `Profile.tinderId` | Tinder | deduplication and embedding relation |
| `Embedding.vectorId` | `<tinderId>-<photo-index>` | Pinecone record ID |
| R2 object key | Tinder ID and photo index | public image URL |

There is no transaction spanning PostgreSQL, R2, Replicate, and Pinecone. A partial failure can therefore leave objects or vectors without a fully completed profile/job workflow.

## Important behavior and mismatches

- The frontend requires an age but the backend drops it; there is no age filtering.
- The backend schema permits an empty photo array, while the job service assumes `photos[0]` exists.
- A reused location does not refresh its timestamp, so its seven-day freshness remains tied to the original location row update.
- A Tinder profile can belong to only one `Location`, despite being discoverable from multiple nearby searches.
- Job progress is inferred from profiles related to the job, while the UI converts it to a percentage using a fixed expectation of 18 profiles.
- The root endpoint is placeholder text rather than an infrastructure health check.
- `PORT` is documented in the example environment file but ignored by the server.
- The architecture sketch in `image.png` remains useful conceptually, but this document reflects the executable source when they differ.

## Failure characteristics

- A process restart can strand `PENDING` or `PROCESSING` jobs because work is not durable.
- Multiple requests can change the same Tinder account location and process profiles concurrently.
- An error after an R2 upload or Pinecone upsert has no compensating cleanup.
- Tinder errors are mostly collapsed to `false`, so job errors lose upstream detail.
- The background function rethrows after marking a job failed, which may surface as an unhandled rejection depending on runtime behavior.
- Search history and individual results are readable without authentication.

These characteristics are acceptable only for controlled prototype use. They define the main architecture work required before hosting.
