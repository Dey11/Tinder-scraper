# Hosting readiness

## Current verdict

Do not place the current applications on a public subdomain yet. The repository proves the core search flow, but the deployment boundary is not secure, durable, or operationally defined.

No deployment provider, account, subdomain, DNS record, runtime, or production resource has been selected or changed as part of this documentation work.

The current recommendation and implementation sequence are in the [demo hosting feasibility plan](plans/demo-hosting-feasibility.md).

## Must resolve before deployment

### 1. Define who may use it

The frontend, job history, job results, and search-creation endpoint have no authentication or authorization. Before hosting, decide whether the product is:

- a private operator tool behind an identity-aware proxy;
- a small invited application with application-level accounts and roles; or
- a public product, which requires a substantially larger abuse, privacy, consent, and compliance design.

For the current prototype, a private operator tool is the smallest safe deployment model.

### 2. Address privacy, consent, and platform rules

The system copies profile names, ages, biographies, identifiers, and photos into PostgreSQL, public object storage, and a vector database. It has no retention period, deletion workflow, audit trail, consent model, or data-subject request process.

The team must obtain appropriate legal and policy review for its intended users, jurisdictions, Tinder account/API use, biometric or similarity processing, and storage of personal data. A subdomain and access gate do not settle those obligations.

### 3. Remove unintended account side effects

Indexing randomly likes or passes profiles. That mutates the Tinder account and is coupled to data ingestion. The intended product behavior must be decided before hosting; it should not remain an incidental scraping mechanism.

### 4. Separate durable work from the web process

Search and indexing can take minutes, but they run as an unawaited function inside the API server. Deployments, crashes, scaling, and request concurrency can strand jobs or interleave Tinder account location changes.

A production design needs a durable queue, a worker, idempotent steps, retry policy, concurrency limits, stale-job recovery, and explicit handling for partial R2/Pinecone/PostgreSQL writes.

### 5. Establish a safe network boundary

Required changes include:

- restrict CORS to the real frontend origin;
- add authentication and authorization to every API route;
- rate-limit search creation and polling;
- validate request sizes and public image URLs, including server-side request forgery protections;
- decide whether R2 images should be private and served with short-lived signed access;
- avoid exposing raw upstream identifiers and internal errors unnecessarily.

### 6. Make runtime configuration deployable

The following values are hardcoded or duplicated:

- backend port `3000`;
- frontend API origin `http://localhost:3000` in two files;
- Pinecone index `face-embeddings`;
- R2 bucket `faces`;
- broad CORS origin `*`.

They need one validated configuration boundary with startup-time checks. Secrets must stay in the chosen host's secret store, never in Git or frontend variables.

### 7. Define production resources and lifecycle

The application needs intentionally provisioned, isolated production resources:

- PostgreSQL with backups, migrations, connection limits, and a supported pinned version;
- Pinecone index with the expected dimension, metric, metadata filtering, and deletion process;
- private or appropriately protected R2 storage with lifecycle and deletion rules;
- Replicate and Mapbox budgets/limits;
- one or more authorized Tinder accounts with token-expiry handling and concurrency rules.

The repository currently contains no application container definition, production process command, migration pipeline, or deployment health check.

### 8. Add operational controls

At minimum, production needs structured logs with secret/PII redaction, health and readiness endpoints, error reporting, job metrics, external-service timeout policy, graceful shutdown, and alerts for failed or stuck jobs. Logs must not record Tinder tokens or sensitive profile payloads.

## Known product decisions still needed

These are not facts the repository can answer:

- exact subdomain and DNS owner;
- hosting provider and target project;
- private versus invited versus public access;
- intended users and jurisdictions;
- lawful basis, retention period, deletion obligations, and acceptable photo exposure;
- whether liking/passing is intentional;
- expected search volume and concurrency;
- production accounts, budgets, and rate limits for every external service;
- whether historical jobs should be visible, and to whom;
- recovery expectations when a provider or worker fails halfway through indexing.

## Suggested implementation order when work is authorized

1. Settle access, privacy, retention, and Tinder-account side-effect decisions.
2. Define the deployment provider, exact subdomain, environments, and resource ownership.
3. Put the API behind authentication and a narrow network/CORS boundary.
4. Extract durable jobs into a worker with serialized Tinder-account access.
5. Centralize and validate configuration; remove hardcoded localhost values.
6. Add migrations, health checks, timeouts, observability, and recovery behavior.
7. Provision isolated production data services and lifecycle policies.
8. Validate locally and in a non-production environment before changing DNS.

This order is guidance only. It does not authorize provisioning, DNS changes, deployment, or production writes.
