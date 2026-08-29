# Tinder Profile Search — AGENTS.md

Tinder Profile Search is a two-application prototype for indexing Tinder recommendations and searching them by fuzzy name and CLIP image similarity. Its primary users are currently repository operators; the system consists of a Next.js browser client, an Express API/background workflow, PostgreSQL metadata, R2 images, and Pinecone vectors.

## Non-Negotiable Core Principles

- Treat profile metadata, photos, vectors, search inputs, and results as sensitive personal data.
- Do not expose the application publicly without an explicit access-control, privacy, retention, and deletion design.
- Keep HTTP transport, job orchestration, persistence, and external-provider behavior at clear boundaries.
- Long-running indexing must not be assumed safe inside a web process for production; durable work and Tinder-account concurrency require an explicit design.
- Preserve cross-system consistency deliberately. PostgreSQL, R2, Replicate, and Pinecone do not share a transaction.
- Never log, commit, return, or copy Tinder tokens or external-service credentials.
- Do not deploy or alter DNS, hosted services, provider resources, or production data without explicit authorization naming the provider and target.

## Note

User instructions take precedence, followed by this file and then global instructions. Keep changes scoped and reversible. The current code is an early prototype, so document observed behavior honestly rather than treating existing shortcuts as permanent architecture. Provider API behavior, policy compliance, and permission to process personal data must not be inferred from working code.

## Project Glossary

- **Search job**: a `SearchLog` record and its asynchronous indexing/search workflow.
- **Managed session**: passkey-authenticated browser session that uses server-owned provider credentials.
- **BYOK session**: browser session that supplies provider credentials from localStorage when creating a job.
- **Data scope**: isolation key shared by PostgreSQL, Pinecone namespaces, and R2 prefixes.
- **Indexed location**: a PostgreSQL `Location` whose data may be reused for seven days within a 100 km match radius.
- **Profile**: stored Tinder recommendation metadata associated with one indexed location.
- **Name match**: a Fuse.js fuzzy-search result over profiles in the selected location.
- **Image match**: one of the top five Pinecone cosine-similarity results for the submitted photo.
- **Tinder token**: the manually supplied `X-Auth-Token` used for private Tinder API calls.
- **Tinder persistent device ID**: the authorized web session's stable `persistent-device-id`, required alongside the token by current recommendation requests.
- **Vector ID**: `<tinderId>-<photo-index>`, shared by PostgreSQL embedding metadata and Pinecone.
- **Frontend**: the Next.js application in `frontend/`.
- **Backend**: the Express application and in-process job workflow in `backend/`.

## Development & Execution Rules

- The repository has two independent pnpm projects and no root package manifest. Preserve `pnpm-lock.yaml` files and use `pnpm install --frozen-lockfile` within the relevant directory.
- Local PostgreSQL is defined by `backend/docker-compose.yaml`. Use only this project's Compose resources; do not remove unrelated Docker resources.
- Production hosting is defined by root `compose.yaml`. Only `frontend` may receive a public domain; `backend`, `retention`, `migrate`, and `postgres` must remain private Compose services.
- Keep `SERVICE_PASSWORD_POSTGRES_URLENCODED` synchronized with the percent-encoded `SERVICE_PASSWORD_POSTGRES`; Prisma uses the encoded value while PostgreSQL receives the raw password.
- Generate Prisma Client with `pnpm exec prisma generate`; runtime code imports it from `@prisma/client`.
- Use `pnpm exec prisma migrate deploy` for an authorized database target. Never use `db push` against hosted data.
- Use the backend scripts: `pnpm dev`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm start`. `PORT` defaults to `3000`.
- Run the retention process with `pnpm start:retention`; hosted deployments must keep one retention worker running.
- Run the frontend on port `3001` during integrated local development because it calls the backend at `http://localhost:3000`.
- Keep local populated secrets in `backend/.env` and hosted secrets in Coolify runtime variables. Do not open, print, commit, or copy populated environment files.
- Pinecone index and R2 bucket names come from environment configuration. Provisioning them is infrastructure work requiring explicit target authorization.
- Do not invoke live Tinder, R2, Pinecone, Replicate, or Mapbox operations merely to verify code. Use type checks, focused tests, and mocked boundaries unless live access is specifically authorized.
- Supabase is not part of this repository. PostgreSQL access remains read-only unless the user explicitly authorizes schema or data writes.
- Preserve the current Next.js App Router, Tailwind, and local shadcn-style component conventions for frontend work.
- Put architectural and hosting documentation under `docs/`. Major future changes require a living plan under `docs/plans/` before implementation.
- For backend changes, run `pnpm exec tsc --noEmit` after Prisma Client is available. For frontend changes, run `pnpm lint`, `pnpm build`, and any focused checks available in proportion to the change.
- Inspect the final diff for secrets, personal data, hardcoded production values, accidental provider calls, and unrelated changes.

## Hosting Guardrails

- Hosting intent alone is not deployment authorization. Obtain the exact subdomain, DNS owner, provider, target project, access model, and environment before making changes.
- Keep all `/api/v1/jobs/*` routes behind signed session authentication and session ownership checks.
- Keep R2 private and use expiring signed URLs. Never add provider credentials to frontend public environment variables.
- The in-process job runner is an explicit low-concurrency demo limitation, not a production durability model.
- Serialize operations that mutate a Tinder account's location or recommendation state until a multi-account session model is intentionally designed.
- Read `docs/hosting-readiness.md` before any deployment or production-hardening task.
