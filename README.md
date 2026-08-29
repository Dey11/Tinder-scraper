# Private Tinder Profile Search

This repository is a controlled-access research application for finding Tinder profiles by fuzzy name match and CLIP image similarity near a location. It contains a Next.js 16 frontend and an Express API that coordinates PostgreSQL, Mapbox, Tinder, private Cloudflare R2 storage, Replicate, and Pinecone.

The repository owner has confirmed written Tinder permission for the intended interview use. That permission is specific to the owner and does not make the integration a public API or remove the need to protect Member Content.

## Access modes

The first screen offers three paths:

- **Interview access:** when `MANAGED_ACCESS_ENABLED=true` and the complete managed provider set is configured, an environment-controlled passkey creates a signed, HTTP-only managed session. Provider keys remain on the server. Disabling managed access or changing `APP_PASSKEY` invalidates existing managed sessions.
- **Use your own keys:** no interview passkey is needed. Users supply Tinder, Mapbox, Replicate, Pinecone, and R2 credentials, which are stored only in that browser's localStorage and sent only when a search begins.
- **Read-only demo:** visible but disabled until a privacy-reviewed fixture dataset is available.

Every job route requires a signed session. Job reads are filtered by the browser session, so knowing a job ID is not sufficient to retrieve it.

## Data handling

- BYOK application records are isolated by session. A dedicated worker removes expired PostgreSQL rows after 24 hours, with up to one cleanup interval of delay.
- BYOK provider credentials are never written to PostgreSQL, logs, job records, cookies, or response bodies. They remain in the running job's memory.
- R2 buckets can remain private. The application uses short-lived signed URLs for Replicate and result rendering; those URLs stay in process memory rather than PostgreSQL.
- Images and vectors written into a BYOK user's own R2 and Pinecone accounts remain subject to that user's provider retention settings. Automatic later deletion is impossible without retaining their credentials, so the entrance flow states this explicitly.
- The indexer does not like or pass profiles. It changes the authorized Tinder account's location and reads recommendations.

## Architecture

```text
browser
  │ same-origin HTTPS
  ▼
Next.js 16
  ├── access and search UI
  └── /api/* server proxy
          ▼
       Express
          ├── signed access sessions and rate limits
          ├── session-owned jobs
          ├── provider adapters
          └── PostgreSQL
                ├── Mapbox / Tinder
                ├── private R2 / Replicate
                └── Pinecone namespace per data scope
```

See [architecture](docs/architecture.md), [hosting readiness](docs/hosting-readiness.md), and the [private access plan](docs/plans/private-access-and-byok.md).
Credential-by-credential setup is in [provider credential setup](docs/provider-credentials.md).

## Local development

Requirements: Node.js 20.9 or newer, pnpm, Docker, and the provider resources listed below.

```bash
cd backend
cp .env.example .env
pnpm install --frozen-lockfile
docker compose up -d db
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm dev
```

In another shell:

```bash
cd frontend
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev -- --port 3001
```

Open `http://localhost:3001`. The frontend proxy uses `BACKEND_INTERNAL_URL=http://localhost:3000`; the browser never needs the backend origin.

## Managed-mode configuration

The backend needs `MANAGED_ACCESS_ENABLED=true` plus:

- application: `NODE_ENV=production`, `DATABASE_URL`, `FRONTEND_ORIGIN`, `APP_SESSION_SECRET`, `APP_PASSKEY`;
- Tinder: `TINDER_AUTH_TOKEN`, `TINDER_PERSISTENT_DEVICE_ID`, and optional `TINDER_CLIENT_VERSION` (defaults to `7.31.0`);
- Mapbox: `MAPBOX_ACCESS_TOKEN`;
- Replicate: `REPLICATE_API_TOKEN`;
- Pinecone: `PINECONE_API_KEY`, `PINECONE_INDEX_NAME`;
- Cloudflare R2: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ACCESS_KEY_ID`, `CLOUDFLARE_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET`.

Generate `APP_SESSION_SECRET` independently from the human-entered passkey and make it at least 32 random characters. The Pinecone index must use 768 dimensions and cosine similarity. The R2 bucket should be private.

For a BYOK-only deployment, set `MANAGED_ACCESS_ENABLED=false`. Managed provider variables and `APP_PASSKEY` may then be empty; the interview card remains visible but disabled. BYOK users still have to supply their complete provider set in their own browser.

## Coolify deployment

Root [`compose.yaml`](compose.yaml) defines the production stack. Assign a domain only to the `frontend` service on its internal port 3000. The backend, retention worker, migration service, and PostgreSQL database have no host ports and must remain private.

Coolify generates the database username and password from `SERVICE_USER_POSTGRES` and `SERVICE_PASSWORD_POSTGRES`. Set `SERVICE_PASSWORD_POSTGRES_URLENCODED` to the percent-encoded form of that same password so reserved characters remain valid in Prisma's connection URL. Set application variables and any enabled managed-provider variables through Coolify's runtime environment settings. Do not mark provider credentials as build variables.

The retention worker runs once at startup and then every `BYOK_CLEANUP_INTERVAL_MINUTES`, which defaults to 60. It deletes only expired BYOK PostgreSQL records; managed interview records do not expire. See the [Coolify deployment plan](docs/plans/coolify-compose-deployment.md).

## Verification

```bash
cd backend
pnpm exec prisma generate
pnpm typecheck
pnpm test
pnpm build

cd ../frontend
pnpm lint
pnpm build
```

The BYOK-only deployment is live at [tinder-demo.sdey.me](https://tinder-demo.sdey.me). Managed interview access remains disabled until an authorized Tinder token is configured and verified. Search work still runs inside one API process; a restart can fail an in-flight BYOK job because its credentials are intentionally not persisted. This is acceptable for a small interview demo, not for a scaled or durable service.
