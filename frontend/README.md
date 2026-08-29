# Frontend

The Next.js 16 App Router application provides the access chooser, local BYOK credential vault, search form, and polling results UI.

## Local development

```bash
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev -- --port 3001
```

`BACKEND_INTERNAL_URL` is server-only and defaults to `http://localhost:3000`. A catch-all route handler proxies `/api/*` to Express, preserving first-party cookies without exposing the internal backend URL to browser code.

## Browser storage

BYOK keys are stored as one versioned JSON record in localStorage. Version 2 adds Tinder's persistent device ID; legacy version 1 records are discarded when credentials are next saved or forgotten. Credentials are included only in the search-creation request; result polling never resends them. “Forget keys” removes the record and ends the application session.

Do not introduce provider values as `NEXT_PUBLIC_*` variables.

## Commands

```bash
pnpm lint
pnpm build
pnpm start -- --port 3001
```

The interface supports keyboard navigation, 44-pixel controls, visible focus states, and reduced motion. Read-only demo mode is intentionally disabled until fixture data is ready.
