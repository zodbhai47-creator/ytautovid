# AutoEdit Studio

A private, browser-based auto video editor. Upload raw footage (and optionally a voiceover),
pick a style, and AutoEdit transcribes it, plans the edit with an AI director, finds matching
free/public-domain B-roll, and builds an editable timeline with captions, motion graphics, maps
and sound. Preview and export both come from the same canvas renderer.

> **Status: Phase 3 of 12.** The app shell, password gate, provider layer, Settings (keys,
> connection tests, model lists, AI cascade) and local project ingest are in place. Generation,
> the renderer, the editor and export are built phase by phase (see `docs/PROGRESS.md`).

## Stack

- Vite + React + TypeScript (strict) + Tailwind CSS + React Router
- zustand, zod, idb, nanoid (added as the phases need them)
- mediabunny for decode / WebCodecs export — Phase 6+
- Vercel serverless functions in `/api` hold every secret

## Local development

Requires Node 20+ (Node 22 LTS recommended) and a desktop Chromium browser for the future
renderer/export work.

```bash
npm install
cp .env.example .env.local      # PowerShell: Copy-Item .env.example .env.local
```

Fill in at least:

```
APP_PASSWORD=whatever-you-want-to-type
SESSION_SECRET=<32+ random characters>
```

Then run the app **with the API runtime**:

```bash
npx vercel login
npx vercel link
npx vercel dev
```

`npm run dev` only serves the static UI. Because `/api` is missing, the app shows an
"API is not running" screen by design. For pure UI work you can bypass the gate locally:

```bash
# .env.local
VITE_DEV_BYPASS_AUTH=true
npm run dev
```

The bypass is compiled out of production builds and never affects the deployed gate.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (UI only, no `/api`) |
| `npx vercel dev` | Full app: UI + serverless functions |
| `npm run build` | Type-check (`tsc -b`) and production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | oxlint |

## How the password gate works

- `POST /api/login` compares the submitted password with `APP_PASSWORD` using a
  constant-time SHA-256 comparison and rate-limits repeated failures per IP.
- On success it sets `ae_session`: `HttpOnly`, `SameSite=Strict`, `Secure` on Vercel
  production/preview, 30-day expiry, signed with HMAC-SHA256 (`SESSION_SECRET`).
- `GET /api/me` is the session probe. Every future `/api` route calls `requireAuth(req, res)`.
- `POST /api/logout` clears the cookie.

## Projects and uploads

Projects are local-first. Uploading an MP4/MOV/WebM (up to 4 GB) reads its duration, resolution
and a thumbnail in the browser, then stores the original file in IndexedDB alongside the project
JSON. A voiceover can be added at creation or later from the project page. Nothing is uploaded to
a server until a future generation step needs it.

- Dashboard and Library read the same IndexedDB records; cards, counts and the storage meter are real.
- Deleting a project or a source file removes its blobs in the same transaction.
- Browser data is per-profile. Clearing site data or using another browser/profile means the
  projects are gone; there is no cloud sync.
- The timeline contract in `src/types/timeline.ts` is already the source of truth for later phases.
  Ingest only marks the `ingest` pipeline step done and fills `project.pipeline.ingest.data`.

## Providers and keys

Providers are deliberately swappable. Each one is defined by an env key and a base URL, so
moving to a different vendor (or a proxy that fronts one) is a configuration change, not a code
change:

| Provider | Key | Base URL override |
| --- | --- | --- |
| Anthropic-compatible | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| OpenAI-compatible | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| Google Gemini | `GEMINI_API_KEY` | `GEMINI_BASE_URL` |
| Deepgram | `DEEPGRAM_API_KEY` | `DEEPGRAM_BASE_URL` |
| Pexels / Pixabay / Flickr | `*_API_KEY` | `*_BASE_URL` |
| NASA | `NASA_API_KEY` (optional) | `NASA_BASE_URL` |

- `GET /api/providers` reports what is configured and which base URL is in effect — never a key.
- `POST /api/test` makes the cheapest authenticated request and returns latency or a readable
  failure (rejected key, missing scope, quota, timeout).
- `POST /api/models` normalizes each provider's model list (cached for five minutes).
- Settings can also save per-browser overrides: they live in `localStorage` and travel in the
  JSON `x-ae-keys` header (registered env names only). Server env values stay the fallback, and
  Storage → *Clear all overrides* removes them. Base URL overrides must be HTTPS unless
  `AE_ALLOW_HTTP_BASE_URLS=1` is set for a local model server.

Connection tests and model lists need the API runtime (`npx vercel dev`), not just `npm run dev`.

## Layout

```
api/                     Vercel functions: auth, provider tests/models and adapters
src/components/project/  Project cards, create dialog, media list, pipeline, header
src/components/settings/ Provider cards, AI cascade, sources, storage
src/hooks/               Provider status/model fetching, project list + storage usage
src/lib/                 API client, key overrides, IndexedDB, ingest, media probes
src/components/ui/       Design system (Button, Input, Modal, Toast, …)
src/components/layout/   Sidebar, TopBar, AppShell, auth gate screens
src/pages/               One file per route
src/providers/           Auth context
src/types/               HyperMotion timeline + EditStyle contracts
PROJECT_BRIEF.md         Product, stack, hard rules and data model
docs/PROGRESS.md         Phase log, decisions, known issues
```

## Deploy

Push to GitHub, import the repo on Vercel (framework preset: Vite, output `dist`), add every
variable from `.env.example` in Project → Settings → Environment Variables, then deploy.
`vercel.json` rewrites non-`/api` paths to `index.html` for client-side routing.

Vercel Hobby is for personal, non-commercial use.
