# Demo hosting feasibility

Status: superseded by [Private access and BYOK](private-access-and-byok.md)

Last verified: 2026-08-29

## Decision

The owner confirmed written Tinder permission and chose a private interview mode plus a self-service BYOK mode. The fixture-backed read-only demo remains a later phase.

The live demo is feasible at low, supervised concurrency once the authorized account contract is tested and deployment targets are named. The chosen implementation protects managed credentials, isolates browser sessions, keeps BYOK keys in localStorage only, and accepts that in-flight jobs are not durable.

## Compatibility evidence

The Tinder web client observed on 2026-08-29 still used:

- API base `https://api.gotinder.com`;
- `X-Auth-Token` authentication;
- `GET /v2/recs/core` for recommendations;
- `POST /v2/meta` for location;
- client version `7.31.0`.

The application now matches those request details and no longer invokes like/pass endpoints. An authenticated response schema has not been tested because no Tinder token was supplied to the workspace. That redacted contract check is the remaining provider feasibility gate.

## Remaining rollout sequence

1. Obtain the environment values listed in the root README.
2. Run the authenticated, redacted Tinder contract check against the dedicated authorized account.
3. Name the deployment provider, project, subdomain, and DNS owner.
4. Provision isolated PostgreSQL, private R2, and Pinecone resources.
5. Apply migrations, deploy both containers, and verify the same-origin proxy and secure cookie.
6. Add the privacy-reviewed read-only fixture dataset later.
