# Demo hosting feasibility plan

Status: proposed

Last verified: 2026-08-29

## Goal

Host a private, reliable demonstration of the search experience on a subdomain without presenting the current prototype as a production service or depending on an unverified live Tinder integration during the demo.

## Recommendation

Build the first hosted demo around synthetic or explicitly permitted fixture profiles. Put the whole site behind an access gate. Keep live Tinder access out of the deployed request path.

This gives the product a dependable demonstration while preserving a separate, controlled compatibility spike for the private API. If written Tinder permission and a dedicated demo account are later available, the live integration can be evaluated without making the public-facing demo depend on it.

## Feasibility verdict

| Version | Feasibility | Reason |
| --- | --- | --- |
| Private fixture-backed UI demo | High | The frontend builds now; fixture results remove account, provider, personal-data, and private-API dependencies. |
| Private live demo using the current backend | Low to medium | Core routes still appear in Tinder's current web client, but authenticated response compatibility is unverified, two request details have drifted, and the job architecture is fragile. |
| Public live scraping/search service | Not recommended | The current security and privacy model is inadequate, and Tinder's current Terms prohibit the core automated/API behavior without written consent. |

Assuming one engineer and an existing host, a private fixture demo is roughly one to two focused days after the access and subdomain choices are made. A defensible live demo is several more days of compatibility work and operational hardening, plus an external dependency that engineering cannot resolve: written permission to use Tinder's API and Member Content this way.

## Evidence gathered

### Dependency state

- Next.js moved from `15.3.1` to `15.5.24`, the current 15.x Maintenance LTS security release.
- All other packages moved to the newest releases inside their existing compatibility boundary.
- Next 16, Prisma 7/8, Pinecone 8, Zod 4, TypeScript 7, Lucide 1, and other major upgrades were intentionally excluded.
- The frontend production build and both TypeScript checks pass.
- `pnpm audit --prod` still reports two high-severity PostCSS advisories through Next 15 and one high-severity `deepmerge-ts` advisory through Prisma 6. Fixing them currently requires overrides or dependency lines outside the approved non-breaking scope. Recheck before deployment and do not expose the demo publicly while they remain unresolved.

### Tinder web API compatibility

On 2026-08-29, an unauthenticated request to `https://api.gotinder.com/v2/recs/core?locale=en` returned HTTP 400 rather than 404. This confirms that the route still exists but does not validate authentication or its response schema.

The current Tinder web bundle at `https://tinder.com/static/build/l/main-508e1c548b45ab971dda.js` contains:

- API base `https://api.gotinder.com`;
- authentication header `X-Auth-Token`;
- recommendations path `/v2/recs/core`;
- location/meta path `/v2/meta` with `POST`;
- like path `/like/{userId}` with `POST`;
- pass path `/pass/{userId}` with `POST`;
- web client version `7.31.0`.

The repository still sends client version `6.15.0` and uses `GET` for like/pass. The recommendation and location route definitions match, but the interaction methods and client version have drifted. No authenticated endpoint was called because no Tinder token is present in the workspace.

### Policy constraint

Tinder's current [Terms of Use](https://policies.tinder.com/terms/intl/en-gb/) prohibit automated access, retrieval, indexing, data mining, and third-party applications that directly interact with the service or Member Content without written consent. They also prohibit using, accessing, or publishing the Tinder API without written consent.

This is a release constraint, not a code bug. Hosting the live scraper should not proceed without written permission and appropriate privacy review.

## Scope

### Included in the recommended demo

- one private subdomain;
- an access gate before every page and API route;
- synthetic or explicitly licensed fixture profiles and photos;
- realistic `PENDING`, `PROCESSING`, `COMPLETED`, and `FAILED` job states;
- the existing name-match and image-match result presentation;
- logs, health checks, and a repeatable deployment;
- clear labeling that the data is demonstrative.

### Excluded

- live scraping or indexing of Tinder Member Content;
- automatic likes, passes, location changes, token refresh, CAPTCHA handling, proxies, or detection evasion;
- public signup or unauthenticated job history;
- multi-account rotation;
- production claims about match accuracy;
- DNS, provider, or production-resource changes until the exact target is authorized.

## Recommended demo architecture

Use one origin so the browser never needs broad CORS:

```text
demo.<domain>
  │ access gate
  ▼
reverse proxy
  ├── /              Next.js frontend
  └── /api/v1/*      Express API
                         └── PostgreSQL job and fixture data
```

Run the frontend and API as separate processes or containers on one host. Route both through the same TLS-terminating proxy. For a fixture demo, R2, Pinecone, Replicate, Mapbox, and Tinder are unnecessary. Store fixture assets with the application or in a private demo bucket.

If a permitted live integration is later approved, add a separate worker that claims jobs from PostgreSQL. Keep the API responsive, recover jobs after restarts, and serialize all work for a Tinder account. Do not run the current unawaited background function inside the web process.

## Implementation phases

### Phase 0: settle the deployment boundary

Decisions required from the owner:

- exact subdomain and DNS owner;
- hosting provider and target project;
- access gate, preferably an identity-aware proxy or a single private demo credential;
- who may view the demo;
- fixture source and permission to use its images;
- maximum demo lifetime and deletion date.

Acceptance criteria:

- every target and owner is named;
- no provider write is implied by this plan;
- the data source and deletion date are documented.

### Phase 1: add deterministic demo mode

- Define a typed search-result fixture contract shared with the existing UI types.
- Add a backend demo adapter that creates jobs and returns deterministic fixture results after a short delay.
- Remove the unused age behavior or implement it consistently in fixtures.
- Make the browser use a same-origin configurable API path instead of hardcoded localhost URLs.
- Ensure job history and results require the same access gate as the form.
- Use synthetic names, biographies, identifiers, and images.

Acceptance criteria:

- the complete search and polling flow works without external credentials;
- no request reaches Tinder, Mapbox, Replicate, Pinecone, or R2;
- a failed-job fixture is demonstrable;
- refreshing the page preserves the demo job in PostgreSQL;
- logs contain no search image URLs or profile payloads.

### Phase 2: make the application hostable

- Read the backend port and frontend API origin from validated configuration.
- Restrict CORS or remove cross-origin browser access entirely.
- Add `/health/live` and `/health/ready` endpoints.
- Add production start scripts and container definitions.
- Pin the PostgreSQL image and introduce Prisma migrations.
- Add structured, redacted logging and graceful shutdown.
- Resolve or formally accept every production dependency advisory.
- Add request-size limits, rate limits, and URL validation even in demo mode.

Acceptance criteria:

- clean install, lint, type checks, and production builds pass in CI;
- the host can restart each process without losing completed jobs;
- all routes return an access challenge when unauthenticated;
- the frontend and API work through the intended subdomain over TLS;
- a dependency audit has no unreviewed high-severity finding.

### Phase 3: deploy the private fixture demo

- Provision only the authorized target resources.
- Store secrets in the host's secret manager.
- deploy behind the access gate;
- perform a desktop and mobile smoke test;
- verify logs, health checks, TLS, and access control;
- record the deletion date and teardown owner.

Acceptance criteria:

- anonymous requests cannot view the form, history, result IDs, or assets;
- the demo flow completes reliably from the final URL;
- no live Tinder data or credential exists in the deployment;
- rollback and teardown steps are tested or documented.

### Phase 4: optional permitted live-API spike

Run this only after written Tinder permission and explicit authorization for a dedicated demo account.

- Supply the token through a local or staging secret store.
- Call only `GET /v2/recs/core` first.
- Record status codes and schema shape with all Member Content redacted.
- Validate fields used by the repository: `data.results`, `user._id`, `bio`, `birth_date`, `name`, `photos`, and `s_number`.
- Confirm whether Tinder still requires `tinder-version` and the other custom headers.
- Do not call meta, like, or pass endpoints in the first probe.
- Remove like/pass behavior from indexing unless it becomes an explicit, permitted product requirement.
- If a location test is later authorized, run it once on the dedicated account and record the reversible account effect.

Acceptance criteria:

- the response contract is captured as a redacted fixture and automated contract test;
- no Member Content persists outside the approved test boundary;
- no like/pass action occurs;
- failures degrade to a clear operator message without crashing the worker;
- the result determines whether live mode is viable, rather than assuming it is.

## Main risks

| Risk | Current level | Mitigation |
| --- | --- | --- |
| Tinder permission and Terms | Blocking for live hosting | Use fixtures, or obtain written consent before any live deployment. |
| Personal and photo data | High | Synthetic fixtures, private access, retention date, no public R2 objects. |
| Private API drift | High | Gated read-only compatibility spike and redacted contract fixture. |
| Account mutation | High | Remove like/pass; serialize any later permitted account work. |
| In-process background jobs | High | PostgreSQL-backed worker before permitted live mode. |
| SSRF through supplied photo URLs | High | Demo fixtures first; allowlisted upload or fetch boundary before live inputs. |
| Dependency advisories | High | Recheck for patched maintenance releases; do not publicly expose unresolved builds. |
| Cloud-host network rejection | Medium to high | Test from the chosen host only after permission; do not add evasion infrastructure. |

## Decision gate

The next implementation should be the private fixture demo, not a live scraper deployment. Live mode remains blocked until Tinder grants written permission, the owner approves a dedicated test account, and an authenticated read-only probe confirms the response contract.
