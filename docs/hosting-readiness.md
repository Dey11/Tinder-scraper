# Hosting readiness

## Verdict

The repository is now a hostable candidate for a small private interview demo, but it has not been deployed. The access boundary, same-origin proxy, private object URLs, rate limits, health checks, containers, migration, and environment configuration are present.

Do not expose it until the exact provider, subdomain, project, database, and secret targets are selected and the authenticated Tinder contract is verified with the authorized account.

## Ready in the repository

- Next.js 16 standalone frontend and Express production scripts;
- signed, HTTP-only managed and BYOK sessions;
- passkey rotation invalidation;
- session-owned job reads and histories;
- exact origin checks and restrictive CORS;
- access and job-creation rate limits;
- server-only frontend proxy;
- private R2 support through expiring signed URLs;
- BYOK data scopes and 24-hour PostgreSQL expiry;
- per-token Tinder operation serialization;
- no Tinder like/pass behavior;
- Prisma migration, liveness/readiness endpoints, graceful shutdown, and Dockerfiles.

## Required before the first deployment

1. Name the hosting provider, exact project/application, subdomain, and DNS owner. No production target is authorized by this pull request.
2. Provision PostgreSQL and run `pnpm exec prisma migrate deploy` as an explicit release step.
3. Create a private R2 bucket and a 768-dimensional cosine Pinecone index for managed mode.
4. Set `NODE_ENV=production`, set `FRONTEND_ORIGIN` to the exact HTTPS subdomain, and supply the managed credentials listed in the root README through the host's secret store.
5. Verify `GET /v2/recs/core` with the authorized Tinder token and capture only a redacted response shape. Then perform one explicitly authorized location test.
6. Confirm the host's request timeout permits the fast `202` response and that the API process is not suspended while its in-process job runs.
7. Add a scheduled PostgreSQL cleanup invocation rather than relying only on opportunistic cleanup.
8. Decide provider lifecycle rules for managed R2 objects and Pinecone vectors.
9. Run a TLS, cookie, origin, mobile, and desktop smoke test at the final URL.

## Deliberate demo limitations

- A deployment or crash can fail an in-flight job.
- Rate limits are process-local and assume one API instance.
- Passkey access is shared rather than individual identity and audit.
- User-owned BYOK provider records cannot be cleaned after keys leave the running job.
- Tinder is a private API dependency and can drift despite written permission.
- The read-only fixture demo has not been implemented.
- `pnpm audit --prod` is clean for the frontend. The Prisma 6 toolchain still reports the `deepmerge-ts` recursive-merge advisory; the patched dependency line is tied to a breaking Prisma major and should be handled as a separate upgrade before broader exposure.

These limits are reasonable for supervised interviews at low concurrency. They are not a production architecture for public or unattended use.
