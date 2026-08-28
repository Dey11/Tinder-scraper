# Tinder Profile Search frontend

This directory contains the Next.js App Router interface for starting a profile search and polling its asynchronous result.

## User flow

- `/` shows a form for name, age, location, and a public photo URL.
- Submitting the form calls `POST http://localhost:3000/api/v1/search`.
- A successful response redirects to `/results/:jobId`.
- The results route polls `GET http://localhost:3000/api/v1/:jobId` every five seconds.
- Completed jobs show fuzzy name matches and Pinecone image matches.

The age field is required by the form but is not part of the backend validation schema or search logic. The photo is not uploaded by the browser; the form sends its URL.

## Local development

The backend currently owns port `3000`, so run the frontend on `3001`:

```bash
pnpm install --frozen-lockfile
pnpm dev -- --port 3001
```

Open `http://localhost:3001`. A configured backend must be running at `http://localhost:3000` for searches and result polling to work.

## Commands

```bash
pnpm dev -- --port 3001
pnpm build
pnpm lint
pnpm start -- --port 3001
```

## Structure

```text
src/
├── app/
│   ├── page.tsx                 Search page
│   └── results/[id]/page.tsx    Polling and result rendering
├── components/
│   ├── search/SearchForm.tsx
│   ├── results/                 Job, name-match, and image-match cards
│   └── ui/                      Local shadcn-style primitives
└── lib/utils.ts
```

## Hosting notes

The API origin is duplicated and hardcoded to `http://localhost:3000` in the search form and results page. It must become a single validated environment-backed configuration before hosting. The public site also needs an access-control decision because the backend currently has no authentication.

See [../docs/hosting-readiness.md](../docs/hosting-readiness.md) for the complete pre-deployment assessment.
