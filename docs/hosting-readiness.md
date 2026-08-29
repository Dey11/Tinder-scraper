# Hosting readiness

## Verdict

The repository is a hostable candidate for a small private interview demo. The access boundary, same-origin proxy, private object URLs, rate limits, health checks, Compose stack, migrations, scheduled retention, and environment configuration are present. It can launch in BYOK-only mode while managed interview access is explicitly disabled.

Do not enable managed interview access until the authenticated Tinder contract is verified with the authorized account. BYOK users are responsible for the provider accounts and authorization they connect.

## Ready in the repository

- Next.js 16 standalone frontend and Express production scripts;
- signed, HTTP-only managed and BYOK sessions;
- an explicit managed-access availability flag and disabled entrance state;
- passkey rotation invalidation;
- session-owned job reads and histories;
- exact origin checks and restrictive CORS;
- access and job-creation rate limits;
- server-only frontend proxy;
- private R2 support through expiring signed URLs;
- BYOK data scopes and 24-hour PostgreSQL expiry;
- a separate hourly PostgreSQL retention worker;
- per-token Tinder operation serialization;
- no Tinder like/pass behavior;
- Prisma migration, liveness/readiness endpoints, graceful shutdown, and Dockerfiles.

## Required before managed interview access

1. Supply the authorized Tinder token and matching persistent device ID through the host's secret store.
2. Verify `GET /v2/recs/core` with that token and capture only a redacted response shape. Then perform one explicitly authorized location test.
3. Confirm the private R2 bucket and 768-dimensional cosine Pinecone index remain appropriate for managed data.
4. Set `MANAGED_ACCESS_ENABLED=true` only after the complete provider set is present.
5. Decide provider lifecycle rules for managed R2 objects and Pinecone vectors.
6. Run a passkey, cookie, origin, mobile, and desktop smoke test at the final HTTPS URL.

## Deliberate demo limitations

- A deployment or crash can fail an in-flight job.
- Rate limits are process-local and assume one API instance.
- Passkey access is shared rather than individual identity and audit.
- User-owned BYOK provider records cannot be cleaned after keys leave the running job.
- Tinder is a private API dependency and can drift despite written permission.
- The read-only fixture demo has not been implemented.
- `pnpm audit --prod` is clean for the frontend. The Prisma 6 toolchain still reports the `deepmerge-ts` recursive-merge advisory; the patched dependency line is tied to a breaking Prisma major and should be handled as a separate upgrade before broader exposure.

These limits are reasonable for supervised interviews at low concurrency. They are not a production architecture for public or unattended use.
