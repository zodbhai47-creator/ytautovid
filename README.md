# AutoEdit Studio

A private, browser-based auto video editor. Upload raw footage (and optionally a voiceover),
pick a style, and AutoEdit transcribes it, plans the edit with an AI director, finds matching
free/public-domain B-roll, and builds an editable timeline with captions, motion graphics, maps
and sound. Preview and export both come from the same canvas renderer.

> **Status: Phase 5 of 12.** The app shell, password gate, provider layer, Settings, local
> project ingest, transcription/cut list, AI director, footage search + vision verification,
> timeline assembly and the shared HyperMotion canvas player are in place. Manual editing and
> MediaBunny export are built phase by phase (see `docs/PROGRESS.md`).

## Stack

- Vite + React + TypeScript (strict) + Tailwind CSS + React Router
- zustand, zod, idb, nanoid (added as the phases need them)
- mediabunny for decode / WebCodecs export — Phase 6 (after Phase 5 sign-off)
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
- `GET /api/me` is the session probe. Every `/api` route calls `requireAuth(req, res)`.
- `POST /api/logout` clears the cookie.

## Projects and uploads

Projects are local-first. Uploading an MP4/MOV/WebM (up to 4 GB) reads its duration, resolution
and a thumbnail in the browser, then stores the original file in IndexedDB alongside the project
JSON. A voiceover can be added at creation or later from the project page. Source footage never
leaves the browser; generation only sends the extracted voice WAV to Deepgram and selected public
thumbnails to the configured AI provider.

- Dashboard and Library read the same IndexedDB records; cards, counts and the storage meter are real.
- Deleting a project or a source file removes its blobs in the same transaction.
- Browser data is per-profile. Clearing site data or using another browser/profile means the
  projects are gone; there is no cloud sync.
- The timeline contract in `src/types/timeline.ts` is already the source of truth for later phases.
  Ingest only marks the `ingest` pipeline step done and fills `project.pipeline.ingest.data`.

## Transcription and AI generation

Press **Generate** on a project to run the full pipeline in the browser. Completed steps are
saved after each stage, so a failed run can be retried and **Regenerate** rebuilds the draft
without duplicating source files.

1. **Audio** — the first uploaded video (or the separate voiceover) is decoded to mono 16 kHz
   WAV. The full voice track and the cut result are stored as derived assets in IndexedDB.
2. **Transcribe** — the browser asks `POST /api/deepgram-token` for a five-minute Deepgram
   token, then uploads the WAV **directly to Deepgram** (`nova-3`, word timestamps,
   smart formatting). Audio never passes through the app server, so long recordings are not
   limited by serverless request-size caps.
3. **Cut list** — removes configured filler words plus silences longer than the style threshold,
   rewrites the voice WAV and remaps word timings. Removed words are excluded from captions.
4. **AI director** — the exact-match cascade (`claude-opus-4-6` → `claude-sonnet-4-6` →
   `claude-haiku-4-5` → Gemini) returns a beat plan whose beats align to the spoken transcript.
   Every beat asks for three specific archive queries and a visual hook in the first three seconds.
5. **Footage search** — `POST /api/footage` searches Pexels, Pixabay, Flickr, NASA, Openverse,
   Wikimedia, Internet Archive and the Library of Congress independently, then ranks and caps the
   merged candidates.
6. **Vision verify** — the top six thumbnails per beat are scored 0–10 against the exact spoken
   sentence; the strongest candidate that scores at least 6 is used.
7. **HyperMotion assembly** — builds the timeline with 1.2–5.5 s B-roll clips, no asset repeat
   inside 60 seconds, the best shot in the opening three seconds, captions and the chosen look.
   The saved `project.timeline` remains the only source of truth.
8. **Validate + preview** — checks track bounds, asset references, caption ranges and duration,
   then paints the draft through the shared canvas renderer with the cut voice track, muted video
   layers, motion, transitions, grade, vignette, grain, letterbox and word-highlighted captions.
   Play, seek, mute, fullscreen, J/K/L shuttle and Space work; editing stays read-only until the
   editor phase.

`/api/ai` and `/api/footage` return HTTP 200 with `{ ok: false, error }` for upstream failures so
the pipeline can show which provider failed instead of losing the message behind a generic 500.
Vision thumbnails are fetched and inlined server-side; `.env.example` documents the test-only
`AE_ALLOW_PRIVATE_IMAGES=1` escape hatch. Never enable it in production.

## Shared renderer (Phase 5)

`src/lib/hm/renderFrame.ts` is the only frame renderer. It takes
`(ctx, timeline, time, frameSources)` and draws in a fixed order: main track → B-roll → look
(grade, tint, vignette, grain, letterbox) → captions. It is a pure function of timeline time, so
the same frame can be reproduced during export.

- `FrameSource` abstracts decoding. `PreviewSource` pools one video/image per asset, keeps active
  clips in sync, preloads the next two clips and pauses the rest. Phase 6 adds a MediaBunny
  `ExportSource` behind the same interface.
- Camera moves are deterministic: punch-in, zoom, pan, shake, Dutch angle and image Ken Burns.
  Transitions include cut, fade, dip-black, dip-white, slide-left, slide-up, whip, zoom-through,
  wipe and blur.
- `src/components/Player.tsx` is the canvas player used by the project and editor pages. It has
  play/pause, scrub, timecode, mute, fullscreen and J/K/L + Space keyboard control; the cut voice
  track is the audio master and video layers stay muted.
- `/dev/render` (after unlock) plays a synthetic 22-second timeline demonstrating every motion
  and transition. It needs no uploads and is useful for checking the renderer after changes.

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
| Openverse / Wikimedia / Internet Archive / LOC | none | `*_BASE_URL` |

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
api/                     Vercel functions: auth, providers, AI cascade, footage, Deepgram token
src/components/project/  Project cards, create dialog, media list, pipeline, header, preview
src/components/Player.tsx Shared canvas player + J/K/L controls
src/components/preview/  TimelinePreview → shared player adapter
src/components/settings/ Provider cards, AI cascade, sources, storage
src/hooks/               Provider data, project generation, asset URLs, storage usage
src/lib/hm/              renderFrame, motion, transitions, look, captions, preview source, render lab
src/lib/pipeline/        Audio, Deepgram, cuts, director, search, vision verify, assemble, validate
src/lib/                 API client, key overrides, IndexedDB, ingest, media probes, WAV tools
src/components/ui/       Design system (Button, Input, Modal, Toast, …)
src/components/layout/   Sidebar, TopBar, AppShell, auth gate screens
src/pages/               One file per route
src/providers/           Auth context
src/types/               HyperMotion timeline, generation payloads + EditStyle contracts
PROJECT_BRIEF.md         Product, stack, hard rules and data model
docs/PROGRESS.md         Phase log, decisions, known issues
```

## Deploy

Push to GitHub, import the repo on Vercel (framework preset: Vite, output `dist`), add every
variable from `.env.example` in Project → Settings → Environment Variables, then deploy.
`vercel.json` rewrites non-`/api` paths to `index.html` for client-side routing.

Vercel Hobby is for personal, non-commercial use.
