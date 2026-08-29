# Architecture and data flow

## Boundary

The browser talks only to the Next.js origin. A server route proxies `/api/*` to the internal Express service. Express is the security and orchestration boundary; direct knowledge of a job ID never grants access.

```text
Browser ──same-origin──► Next.js ──internal HTTP──► Express
                                                   ├── PostgreSQL
                                                   ├── Mapbox
                                                   ├── Tinder
                                                   ├── private R2
                                                   ├── Replicate
                                                   └── Pinecone
```

## Access model

`POST /api/v1/access/passkey` verifies `APP_PASSKEY` with a constant-time digest comparison. A successful response sets a signed, HTTP-only, SameSite=Strict cookie. Managed claims carry a hash of the active passkey, so changing the environment value invalidates prior sessions immediately.

`POST /api/v1/access/byok` issues the same kind of signed session without the interview passkey. That session is useful only with a complete provider credential set in the search-creation request. Credentials are validated and passed to adapters in the in-memory job closure; no persistence model accepts them.

Both modes receive a random session ID. Every job read and history query filters on that ID. Managed profile data shares the `managed` scope for location-index reuse, while jobs remain private to the browser session. BYOK scopes include their session ID, isolating PostgreSQL rows, Pinecone namespaces, and R2 key prefixes.

## Search sequence

1. The browser submits one search to `POST /api/v1/jobs/search`. BYOK mode includes credentials from localStorage in this request only.
2. Express validates the input and credentials, inserts a session-owned `SearchLog`, and returns `202`.
3. The in-process job geocodes the location with Mapbox and looks for a fresh location in the current data scope.
4. If no index can be reused, the Tinder account lock serializes `POST /v2/meta` and `GET /v2/recs/core` for that token.
5. Profile images are copied into a private R2 prefix. A 15-minute signed URL is sent to the pinned Replicate CLIP model.
6. Embeddings are written to the scope's Pinecone namespace. PostgreSQL stores R2 object keys, not public URLs.
7. Fuse.js finds name matches and Pinecone returns five image matches for the location.
8. The job persists raw object keys and vector metadata, while signed result URLs remain only in an in-memory result cache for the session lifetime. It then becomes `COMPLETED`.
9. The frontend polls the session-owned result every five seconds. Provider keys are not resent.

The indexer never likes or passes a profile.

## Persistence and retention

`SearchLog` stores `sessionId`, `scopeId`, access mode, and optional expiry. `Location`, `Profile`, and `Embedding` store the data scope and optional expiry. Profile uniqueness is `(scopeId, tinderId)`. Pinecone uses the same scope as a namespace; R2 object keys begin with the encoded scope.

An independent retention worker deletes expired BYOK PostgreSQL jobs and location graphs once at startup and then hourly. The deletion query requires both an expired timestamp and a BYOK access mode or scope, so managed data remains. User-owned R2 objects and Pinecone vectors remain in the user's accounts because later cleanup cannot authenticate without violating the localStorage-only credential rule.

## Failure model

Search work is not durable. A restart may leave a job pending or processing, loses BYOK credentials permanently, and invalidates cached signed image links for completed jobs. The workflow also crosses PostgreSQL, R2, Replicate, and Pinecone without a transaction, so partial provider records can remain after a failure.

This is an explicit interview-demo tradeoff. A durable worker requires either encrypted temporary credential storage or a different browser-mediated protocol.
