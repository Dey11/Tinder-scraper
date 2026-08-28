# Tinder Profile Search

Tinder Profile Search is a prototype for finding profiles by name and photo similarity within a geographic area. A user supplies a name, an age, a location, and a public photo URL. The system creates an asynchronous search job, reuses recently indexed location data when possible, and otherwise retrieves profiles through Tinder's private API before returning text and image matches.

> [!WARNING]
> This repository is not ready for public hosting. It has no user authentication or authorization, permissive CORS, in-process background work, hardcoded local API URLs, and no retention or deletion controls for personal data. It also depends on a manually acquired Tinder token and private API behavior that may change without notice. See [Hosting readiness](docs/hosting-readiness.md) before any deployment work.

## What the product does

1. The frontend sends a name, location, and photo URL to the backend and receives a job ID.
2. The backend geocodes the location with Mapbox.
3. It reuses an indexed location if one was updated within seven days and is less than 100 km away.
4. Otherwise, it changes the authenticated Tinder account's location, retrieves recommended profiles, stores their metadata and photos, generates CLIP embeddings, and indexes the embeddings.
5. It searches profiles from the selected location with Fuse.js name matching and returns the five closest Pinecone image matches.
6. The results page polls the job every five seconds until it completes or fails.

The age field shown in the UI is currently not used by the backend. A new-location indexing run also randomly likes or passes each retrieved profile, so it changes the state of the Tinder account.

## Repository map

```text
.
├── backend/                 Express API and asynchronous indexing/search workflow
│   ├── prisma/              PostgreSQL schema
│   └── src/
│       ├── controllers/     HTTP request handling
│       ├── repository/      Prisma data access
│       ├── services/        Tinder, R2, Replicate, Pinecone, and job orchestration
│       └── types/           Runtime input schema and TypeScript types
├── frontend/                Next.js App Router interface
├── docs/                    Architecture and hosting notes
└── image.png                Original architecture sketch
```

More detail:

- [Architecture and data flow](docs/architecture.md)
- [Backend setup and API](backend/README.md)
- [Frontend setup and behavior](frontend/README.md)
- [Hosting readiness](docs/hosting-readiness.md)

## Technology

- Next.js 15, React 19, TypeScript, and Tailwind CSS 4
- Express 5 and Zod
- PostgreSQL and Prisma
- Pinecone for 768-dimensional image vectors
- Cloudflare R2 for copied profile photos
- Replicate's CLIP feature model for image embeddings
- Mapbox geocoding
- Tinder's private web API

## Local setup

The repository has separate pnpm projects and no root package scripts. The existing lockfiles should be treated as authoritative.

### 1. Start PostgreSQL

```bash
cd backend
docker compose up -d db
```

The compose file exposes PostgreSQL on `localhost:5432` with development-only credentials.

### 2. Configure and build the backend

```bash
cd backend
cp .env.example .env
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec tsc
node dist/index.js
```

Fill every external-service value in `backend/.env` before starting the API. The backend currently listens on port `3000`; although `PORT` appears in the example environment file, the source does not read it.

The Pinecone index named `face-embeddings` and the R2 bucket named `faces` must already exist. See [backend/README.md](backend/README.md) for their expected configuration.

### 3. Start the frontend on a different port

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev -- --port 3001
```

Open `http://localhost:3001`. Port `3001` is required locally because the frontend currently calls the API at `http://localhost:3000` and both applications otherwise default to port `3000`.

## Environment variables

All backend secrets belong in `backend/.env`, which is ignored by Git.

| Variable | Purpose | Current behavior |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | Required by Prisma |
| `TINDER_AUTH_TOKEN` | Tinder `X-Auth-Token` value | Required for location changes and profile retrieval |
| `MAPBOX_ACCESS_TOKEN` | Forward geocoding | Required for every search |
| `CLOUDFLARE_ACCOUNT_ID` | R2 endpoint construction | Required when indexing a new location |
| `CLOUDFLARE_ACCESS_KEY_ID` | R2 access | Required when indexing a new location |
| `CLOUDFLARE_SECRET_ACCESS_KEY` | R2 access | Required when indexing a new location |
| `CLOUDFLARE_PUBLIC_URL` | Public base URL for stored images | Returned in results and sent to Replicate |
| `PINECONE_API_KEY` | Vector upsert and query access | Required at backend startup |
| `REPLICATE_API_TOKEN` | CLIP embedding generation | Required for every image search |
| `PORT` | Intended API port | Present in `.env.example`, but currently ignored |

Never commit populated environment files or tokens.

## Current API

All API routes are mounted at `/api/v1`.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/search` | Validate input, create a search job, and return `202` with its ID |
| `GET` | `/api/v1/:jobId` | Return one job's status and completed results |
| `GET` | `/api/v1/` | Return job history |
| `GET` | `/` | Return the placeholder text `Hello World!` |

Example search request:

```json
{
  "name": "Example",
  "location": "City, Country",
  "photos": ["https://example.com/photo.jpg"]
}
```

The backend schema currently accepts any strings and does not reject an empty `photos` array, but the implementation requires at least one publicly retrievable image URL.

## Development status

This is an early prototype with no automated tests and minimal package scripts. It demonstrates the core indexing and search flow, but it should be treated as an internal research system until the security, privacy, reliability, and deployment blockers in [docs/hosting-readiness.md](docs/hosting-readiness.md) are resolved.
