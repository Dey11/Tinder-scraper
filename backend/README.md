# Backend

The Express API owns access sessions, session-scoped jobs, provider orchestration, and PostgreSQL persistence.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm dev
pnpm typecheck
pnpm test
pnpm build
pnpm start
pnpm start:retention
```

Copy `.env.example` to `.env` for local development. `APP_SESSION_SECRET` must contain at least 32 characters. Managed interview mode also requires `MANAGED_ACCESS_ENABLED=true`, `APP_PASSKEY`, and every provider credential. If the flag is false or any managed value is absent, the API advertises managed mode as unavailable and refuses passkey sessions. BYOK mode can issue a session without managed credentials, but each search must include a complete user-owned provider set.

Set `NODE_ENV=production` on a hosted runtime. That enables Secure cookies and makes the exact `FRONTEND_ORIGIN` check mandatory even when an Origin header is absent.

The checked-in migration is a fresh baseline because the prototype previously used only `prisma db push`. Point a hosted deployment at a new database. An existing prototype database must be backed up and intentionally baselined or migrated; do not run the initial migration over its existing tables.

## Routes

Public infrastructure routes:

- `GET /health/live`
- `GET /health/ready`

Access routes:

- `GET /api/v1/access/session`
- `POST /api/v1/access/passkey`
- `POST /api/v1/access/byok`
- `POST /api/v1/access/logout`

Authenticated, session-owned job routes:

- `POST /api/v1/jobs/search`
- `GET /api/v1/jobs/:jobId`
- `GET /api/v1/jobs/`

State-changing routes require the exact configured `FRONTEND_ORIGIN`. Access and search creation are rate limited. Managed credentials always come from server configuration; client-supplied credentials are ignored in managed mode.

## Provider resources

- Pinecone index: 768 dimensions, cosine metric. Each managed or BYOK data scope uses a namespace.
- Cloudflare R2: private bucket. Stored profile rows contain object keys; time-limited signed URLs are issued during a job and cached only in process memory.
- Replicate: pinned `andreasjansson/clip-features` model version.
- Tinder: `POST /v2/meta` for location and `GET /v2/recs/core` for recommendations. Current web requests require the token's `persistent-device-id` context. No like or pass endpoint is called.

BYOK PostgreSQL rows expire after 24 hours. A separate retention process runs once at startup and every `BYOK_CLEANUP_INTERVAL_MINUTES`, which defaults to 60. Run it alongside the API in hosted environments. The cleanup requires both an expired timestamp and a BYOK access mode or scope, so it cannot remove managed interview data.

Objects and vectors created in the user's provider accounts cannot be deleted later without retaining their credentials; users are warned before entering BYOK mode.

## Operational limitation

Jobs run asynchronously inside the API process. Tinder location mutation and recommendation reads are serialized per token, but work is not durable across restarts. Moving jobs to a durable worker would require encrypted credential persistence or a browser-mediated resumable protocol, which conflicts with the current localStorage-only decision.
