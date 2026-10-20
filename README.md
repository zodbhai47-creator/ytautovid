# AutoEdit Studio

A private, browser-based auto video editor. Upload raw footage (and optionally a voiceover),
pick a style, and AutoEdit transcribes it, plans the edit with an AI director, finds matching
free/public-domain B-roll, and builds an editable timeline with captions, motion graphics, maps
and sound. Preview and export both come from the same canvas renderer.

> **Status: Phase 1 of 12.** The app shell, design system, routing and password gate are in place.
> Generation, the renderer, the editor and export are built phase by phase (see `docs/PROGRESS.md`).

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

## Layout

```
api/                     Vercel functions (auth today; AI, stock, media later)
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
