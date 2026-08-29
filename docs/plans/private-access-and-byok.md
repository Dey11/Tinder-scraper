# Private access and BYOK plan

Status: implemented; awaiting deployment target and live credential verification

Last updated: 2026-08-29

## Goal

Turn the prototype into a hostable private interview application with three first-entrance choices:

1. Managed interview access, unlocked with an environment-controlled passkey and server-owned provider credentials.
2. Bring your own keys, available without the interview passkey and powered only by provider credentials stored in that browser's localStorage.
3. Read-only demo, shown as unavailable until a separate fixture dataset is ready.

Every backend route that reads or creates jobs must require a signed application session. Job IDs alone must never grant access.

## Confirmed decisions

- `APP_PASSKEY` is the shared interview passkey and can be rotated through the backend environment.
- Rotating `APP_PASSKEY` and restarting or redeploying the API invalidates existing managed sessions.
- `APP_SESSION_SECRET` signs HTTP-only session cookies and is separate from the passkey.
- Managed sessions use server-owned Tinder, Mapbox, Replicate, Pinecone, and R2 credentials.
- BYOK sessions do not require the interview passkey.
- BYOK users supply their own Tinder, Mapbox, Replicate, Pinecone, and R2 configuration.
- BYOK credentials use a versioned localStorage record. The server may use them while a job runs but must never write them to PostgreSQL, application logs, or job results.
- BYOK profiles and results are isolated by browser session and expire from PostgreSQL after 24 hours. Provider-owned R2 objects and Pinecone vectors follow the user's own retention because later cleanup cannot authenticate without retaining their credentials.
- The BYOK setup screen must state the localStorage and 24-hour retention behavior before saving.
- Read-only mode is visible but disabled in this change.
- Tinder permission has been confirmed by the repository owner.

## Non-goals

- Deploying or changing DNS in this pull request.
- Building the read-only fixture dataset.
- Persisting BYOK credentials on the server.
- Automating Tinder login, token refresh, account creation, CAPTCHA handling, proxies, or account rotation.
- Adding likes or passes to the indexing workflow.
- Making in-memory rate limits suitable for horizontally scaled deployment.

## Chosen architecture

### One browser origin

The browser calls `/api/v1/*` on the Next.js origin. A Next.js server route proxies those requests to the internal Express URL. This keeps cookies first-party and removes the need for browser-visible backend hostnames or permissive CORS.

```text
browser
  │ HTTPS, same origin
  ▼
Next.js
  ├── pages and assets
  └── /api/v1/* rewrite
          ▼
       Express
          ├── access module
          ├── job module
          ├── provider module
          └── PostgreSQL
```

### Access module

The access module presents one small interface to routes:

```ts
type AccessContext = {
  mode: "managed" | "byok";
  sessionId: string;
  scopeId: string;
};
```

It hides constant-time passkey comparison, cookie signing, expiry, passkey-version checks, origin checks, cookie parsing, and request authentication.

Managed sessions use `scopeId = "managed"` so interviews can reuse a server-owned location index. Job access still uses the random `sessionId`, preventing one interview browser from reading another interview's jobs.

BYOK sessions use a session-derived scope, preventing profile, location, vector, and object-key collisions between browsers.

### Credential module

Provider credentials cross one seam:

```ts
type ProviderCredentials = {
  tinderAuthToken: string;
  tinderPersistentDeviceId: string;
  tinderClientVersion: string;
  mapboxAccessToken: string;
  replicateApiToken: string;
  pineconeApiKey: string;
  pineconeIndexName: string;
  cloudflareAccountId: string;
  cloudflareAccessKeyId: string;
  cloudflareSecretAccessKey: string;
  cloudflareBucket: string;
};
```

Managed credentials come from validated backend environment variables. BYOK credentials come from the authenticated search request and remain only in the running job's memory. Provider adapters receive credentials rather than reading process-wide environment state.

### Session-scoped data

`SearchLog` stores `sessionId`, `scopeId`, `accessMode`, and `expiresAt`. All reads filter by `sessionId`.

`Location`, `Profile`, and `Embedding` store `scopeId`. Profile uniqueness becomes `(scopeId, tinderId)`. Pinecone records and R2 object keys also include the scope.

Managed records do not expire automatically. BYOK records receive the same 24-hour expiry. A separate worker runs at startup and hourly, deleting expired BYOK jobs and indexed data without touching managed data.

### Background work

This pull request keeps one-process asynchronous jobs but makes the limitation explicit. Credentials remain in the job closure and never enter durable storage. A server restart marks the eventual job stale and the user must start again.

A durable worker would require encrypted server-side credential persistence or a resumable browser protocol, both of which conflict with the confirmed localStorage-only rule. That redesign remains outside this change.

## Security controls

- Constant-time passkey comparison.
- Signed HTTP-only, Secure-in-production, SameSite=Strict session cookie.
- Managed-session claims include a hash of the current `APP_PASSKEY`, so rotation revokes old sessions.
- Session expiry defaults to eight hours.
- Exact frontend origin validation on state-changing requests.
- Exact CORS origin when cross-origin development is explicitly configured.
- Helmet security headers.
- Rate limits for access and job creation routes.
- Request body size limit.
- No credentials in URLs, logs, database fields, errors, or response bodies.
- Every job and history query filters by session ID.
- BYOK retention notice and a visible "Forget keys" action.
- Public health endpoints reveal no configuration.

## First-entrance interface

The entrance page uses three mode cards. Managed access opens a passkey form. BYOK opens the provider-key form and retention disclosure. Read-only remains disabled with a clear "Coming later" state.

The interface stays within the existing warm rose identity but moves it onto a dark ink background for privacy and focus. Motion is limited to:

- 100 to 150 ms hover and press feedback on eligible controls;
- a 250 ms opacity and eight-pixel panel transition when changing entrance modes;
- no looping decorative motion;
- an opacity-only reduced-motion alternative.

## Validation

### Backend

- Passkey success, failure, rotation invalidation, expiry, and logout tests.
- BYOK session issuance and credential-schema tests.
- Job creation, job status, and history reject missing sessions.
- Job reads reject a different valid session.
- Managed requests ignore client-supplied credentials.
- BYOK requests require a complete credential set.
- Credential values never appear in persisted job data.
- Prisma Client generation and TypeScript checks pass.

### Frontend

- Next.js 16 production build passes.
- ESLint passes without errors.
- Mode choice and both forms work with keyboard only.
- Errors connect to their fields and announce through live regions.
- Keys survive reload in the same browser and disappear after "Forget keys".
- Results polling sends no provider credentials.
- The UI reflows at 320 px and respects reduced motion.

## Required configuration

### Backend-managed access

- `APP_PASSKEY`
- `APP_SESSION_SECRET`
- `FRONTEND_ORIGIN`
- `DATABASE_URL`
- `TINDER_AUTH_TOKEN`
- `TINDER_PERSISTENT_DEVICE_ID`
- `MAPBOX_ACCESS_TOKEN`
- `REPLICATE_API_TOKEN`
- `PINECONE_API_KEY`
- `PINECONE_INDEX_NAME`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_ACCESS_KEY_ID`
- `CLOUDFLARE_SECRET_ACCESS_KEY`
- `CLOUDFLARE_R2_BUCKET`

Optional backend settings:

- `PORT`, default `3000`
- `TINDER_CLIENT_VERSION`, default `7.31.0`
- `SESSION_TTL_HOURS`, default `8`
- `BYOK_RETENTION_HOURS`, fixed to `24` unless deliberately changed
- `BYOK_CLEANUP_INTERVAL_MINUTES`, default `60`

### Frontend host

- `BACKEND_INTERNAL_URL`, the server-only Express origin used by the Next.js rewrite

No provider credential is exposed through a `NEXT_PUBLIC_*` variable.

## Rollout order

1. Upgrade to Next.js 16 and confirm the application builds.
2. Add the access and credential modules with focused tests.
3. Add session ownership and scope to the data model and repositories.
4. Refactor provider adapters to accept job credentials.
5. Add the entrance and BYOK credential flows.
6. Add host configuration, health checks, cleanup, and documentation.
7. Test the application with mocked providers.
8. Open the pull request without deploying.
