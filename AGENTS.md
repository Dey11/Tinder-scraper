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
- **Indexed location**: a PostgreSQL `Location` whose data may be reused for seven days within a 100 km match radius.
- **Profile**: stored Tinder recommendation metadata associated with one indexed location.
- **Name match**: a Fuse.js fuzzy-search result over profiles in the selected location.
- **Image match**: one of the top five Pinecone cosine-similarity results for the submitted photo.
- **Tinder token**: the manually supplied `X-Auth-Token` used for private Tinder API calls.
- **Vector ID**: `<tinderId>-<photo-index>`, shared by PostgreSQL embedding metadata and Pinecone.
- **Frontend**: the Next.js application in `frontend/`.
- **Backend**: the Express application and in-process job workflow in `backend/`.

## Development & Execution Rules

- The repository has two independent pnpm projects and no root package manifest. Preserve `pnpm-lock.yaml` files and use `pnpm install --frozen-lockfile` within the relevant directory.
- Local PostgreSQL is defined by `backend/docker-compose.yaml`. Use only this project's Compose resources; do not remove unrelated Docker resources.
- Generate Prisma Client with `pnpm exec prisma generate`. The configured output is `backend/src/generated/prisma`, which is ignored.
- Local schema initialization currently uses `pnpm exec prisma db push`. Treat production schema changes as migrations and require explicit database-write authorization.
- Compile the backend with `pnpm exec tsc` and start `backend/dist/index.js` with Node. The API port is currently hardcoded to `3000`.
- Run the frontend on port `3001` during integrated local development because it calls the backend at `http://localhost:3000`.
- Keep all populated secrets in `backend/.env`. Do not open, print, commit, or copy populated environment files.
- The fixed external resource names are Pinecone index `face-embeddings` and R2 bucket `faces`; changing or provisioning them is infrastructure work requiring explicit target authorization.
- Do not invoke live Tinder, R2, Pinecone, Replicate, or Mapbox operations merely to verify code. Use type checks, focused tests, and mocked boundaries unless live access is specifically authorized.
- Supabase is not part of this repository. PostgreSQL access remains read-only unless the user explicitly authorizes schema or data writes.
- Preserve the current Next.js App Router, Tailwind, and local shadcn-style component conventions for frontend work.
- Put architectural and hosting documentation under `docs/`. Major future changes require a living plan under `docs/plans/` before implementation.
- For backend changes, run `pnpm exec tsc --noEmit` after Prisma Client is available. For frontend changes, run `pnpm lint`, `pnpm build`, and any focused checks available in proportion to the change.
- Inspect the final diff for secrets, personal data, hardcoded production values, accidental provider calls, and unrelated changes.

## Hosting Guardrails

- Hosting intent alone is not deployment authorization. Obtain the exact subdomain, DNS owner, provider, target project, access model, and environment before making changes.
- Do not expose `GET /api/v1/`, `GET /api/v1/:jobId`, or `POST /api/v1/search` without authentication and authorization.
- Do not rely on permissive CORS, public R2 objects, an in-process background function, or manual token replacement as production architecture.
- Serialize operations that mutate a Tinder account's location or recommendation state until a multi-account session model is intentionally designed.
- Read `docs/hosting-readiness.md` before any deployment or production-hardening task.
