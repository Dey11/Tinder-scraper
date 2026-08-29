# Coolify Compose deployment

Status: Coolify application configured; BYOK-only deployment pending

Last updated: 2026-08-29

## Goal

Run the private demo as one Coolify Docker Compose application. Only the Next.js frontend receives a public domain. Express, PostgreSQL, migrations, and retention cleanup stay on the private Compose network.

## Context

The repository already has production Dockerfiles and same-origin frontend proxying, but it did not have a production Compose definition or scheduled PostgreSQL retention process. The target is a low-concurrency interview demo, not a durable public service.

## Scope

- Build the frontend and backend from their existing Dockerfiles.
- Provision an isolated PostgreSQL 16 container with persistent storage.
- Apply checked-in Prisma migrations before application startup.
- Run an hourly cleanup worker for expired BYOK PostgreSQL rows.
- Route the public domain only to the frontend on its internal port 3000.
- Keep provider and application secrets in Coolify runtime variables.

## Non-goals

- Durable search-job execution across deployments or crashes.
- Automatic deletion from user-owned R2 buckets or Pinecone indexes.
- Read-only fixture mode.
- Horizontal scaling or multi-account Tinder scheduling.

## Chosen architecture

`compose.yaml` defines five services:

1. `postgres` stores application metadata in a named volume and exposes no host port.
2. `migrate` waits for PostgreSQL and runs `prisma migrate deploy` once.
3. `backend` starts only after migrations succeed and exposes port 3000 to the private network.
4. `retention` uses the backend container build, runs once at startup and hourly thereafter, and deletes only expired BYOK rows and scopes.
5. `frontend` proxies `/api/*` to `http://backend:3000` and is the only service assigned a Coolify domain.

Coolify generates the PostgreSQL username and password through `SERVICE_USER_POSTGRES` and `SERVICE_PASSWORD_POSTGRES`. `SERVICE_PASSWORD_POSTGRES_URLENCODED` contains the percent-encoded form used only in Prisma connection URLs, preventing reserved characters in a strong database password from changing URL semantics. Secrets remain runtime variables and never enter an image build. `MANAGED_ACCESS_ENABLED=false` permits a BYOK-only launch without server-owned provider credentials; the API and entrance screen keep interview access unavailable until the flag and complete provider set are present.

## Alternatives considered

- Running cleanup from job-history requests was rejected because deletion depended on user traffic.
- Running cleanup inside the API process was rejected because retention should have its own lifecycle and failure boundary.
- Publishing the backend on another hostname was rejected because the Next.js proxy already provides a same-origin boundary.
- Using an external managed database remains viable later, but a private Compose database is the smallest model for this demo.

## Validation

- Prisma generation, backend type checking, focused cleanup tests, and backend build.
- Frontend lint and production build.
- `docker compose config` with placeholder secrets.
- Fresh PostgreSQL migration and container health checks.
- Final HTTPS smoke test after the exact Coolify target and DNS record are authorized.

## Risks

- The search workflow still runs in the API process and can fail during deployment.
- The one-shot migration service must succeed before backend and retention containers start.
- PostgreSQL volume backups depend on the Coolify server's backup policy.
- The available Cloudflare token cannot see the `sdey.me` DNS zone, so another DNS credential or a manual record is required.

## Current status

The isolated Coolify project, production environment, Compose application, runtime secrets, and `tinder-demo.sdey.me` frontend mapping are configured. The initial launch is intentionally BYOK-only because no authorized managed Tinder token is available. Repository work is verified locally, including a fresh migration, an expired-record cleanup check, and a private frontend-to-backend proxy smoke test. Public HTTPS still requires DNS authority for `sdey.me`; the available Cloudflare token cannot see that zone.
