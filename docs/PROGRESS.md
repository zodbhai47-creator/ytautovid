# PROGRESS

_Last updated: Phase 1 complete — October 2026_

## Done

### Phase 0 — Setup
- Vite React + TypeScript project scaffolded in `autoedit-studio/`.
- `PROJECT_BRIEF.md` contains the product brief, hard rules and full data model.
- Git initialised at the end of Phase 1; commit `phase 1: app shell, design system, routing, password gate`.

### Phase 1 — Shell, design system, password gate
- **Tooling:** Vite 8, React 19, TypeScript 6 (strict), Tailwind 3.4, React Router 6,
  lucide-react, Montserrat (500–900) + JetBrains Mono (400/500) bundled locally.
- **Design system** in `src/components/ui/`: Button, Input, Select, Slider, Toggle, Tabs,
  Modal, ConfirmDialog, Toast, ProgressSteps, EmptyState, Card (header/body/footer).
  Dark cinematic tokens in `tailwind.config.js` + `src/index.css`: `#07070a` canvas,
  `#101017`/`#15151f` panels, `#2a2a3a` borders, `#A855F7` accent, Montserrat everywhere,
  JetBrains Mono timecodes, visible focus rings, reduced-motion-safe CSS transitions.
- **Layout:** fixed 248 px sidebar with active rail indicator, local-first storage card,
  mobile drawer; sticky top bar with breadcrumb, search placeholder, settings and sign-out.
- **Routes:** `/login`, `/` dashboard, `/project/:id`, `/editor/:id`, `/library`, `/styles`,
  `/settings`, 404. Every route has a polished, intentional state (no "lorem ipsum").
- **Password gate:**
  - `api/login.ts` — POST, constant-time SHA-256 password compare, per-IP limit
    (10 failures / 10 min), 30-day HMAC-SHA256 session cookie
    (`HttpOnly`, `SameSite=Strict`, `Secure` on Vercel prod/preview).
  - `api/me.ts` — session probe, `api/logout.ts` — clears cookie.
  - `api/_auth.ts` — `requireAuth(req, res)`, cookie signing/verification, `noStore`.
  - `SESSION_SECRET` shorter than 24 chars is rejected; missing config returns an
    actionable 500 instead of silently allowing access.
- **Frontend auth:** `AuthProvider` probes `/api/me`; `ProtectedRoute` renders a splash,
  an offline/API-missing screen with `npx vercel dev` instructions and retry, or redirects
  to `/login` preserving the attempted path. Login page is a two-panel brand + gate layout.
- **Config:** `vercel.json` SPA rewrite (API paths excluded) + security headers;
  `.env.example` documents every provider variable; `.env*` git-ignored; README written.
- **Types:** `src/types/timeline.ts` and `src/types/style.ts` mirror the brief exactly.

## Deviations from the brief (intentional)

| Item | Brief | Actual | Why |
| --- | --- | --- | --- |
| React | 18 | 19.3 | Current `create-vite` default; all APIs used are compatible. |
| Vite / TS | (unspecified) / 5 | 8.3 / 6.0 | Current stable scaffold. Strict mode explicitly enabled. |
| Icons | lucide-react | same | — |
| Mono font | JetBrains Mono named | bundled via `@fontsource/jetbrains-mono` | Guarantees the timecode look offline. |
| `vercel.json` `maxDuration` | 300 for `api/ai.ts` | deferred | The function does not exist until Phase 4; referencing it now can fail deployment. |

## How to verify Phase 1

1. `Copy-Item .env.example .env.local`, set `APP_PASSWORD` and a 32+ char `SESSION_SECRET`.
2. `npx vercel dev` → open the printed URL.
3. Wrong password → inline error after a real round-trip; 10 failures → 429 message.
4. Correct password → dashboard; reload keeps the session; sign-out returns to `/login`.
5. Visit `/library`, `/styles`, `/settings`, `/project/demo`, `/editor/demo`, and a bad URL.
6. `npm run build` must finish with zero type errors.

### Verification evidence (Phase 1)

- **Auth flow:** 17/17 checks passed against a mock `req`/`res` harness — session cookie
  flags, HMAC tamper rejection, expiry, wrong/empty password, rate-limit 429 after 10
  failures, `requireAuth` 401 responses, and logout clearing the cookie.
- **Login UX:** mock server run on `:4173` confirmed wrong password → inline alert, correct
  password → `/`, unauthenticated `/settings` → `/login` with the attempted path preserved.
- **Accessibility:** Lighthouse 100 for accessibility, best practices and SEO on `/login`,
  `/`, `/editor/:id`, `/styles`, `/settings`, `/library` and `/project/:id` (1600×1100).
- **Visual QA:** headless Chrome captures at 1600×1100 for every route and every Settings
  tab; no layout overflow, no clipping in the editor inspector, all focus states visible.
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines (largest is
  `src/pages/StylesPage.tsx` at 236). Page-level composition lives in
  `components/dashboard/`, `components/editor/` and `components/settings/`.
- **Settings deep links:** `?tab=providers|cascade|sources|storage` is the source of truth,
  so a tab can be bookmarked or linked from elsewhere; `providers` stays on a clean URL.

Fixes made during QA: project-grid `items-start` alignment; editor inspector scroll region;
modal focus trap + focus restore; `Toggle` `hideLabel` for icon-only switches; muted/faint
text tokens raised to WCAG-safe contrast (`#9A9AAF` / `#808096`); decorative "empty" lane
labels removed; toast container exposed as a labelled region; login wrapped in `<main>`;
`robots.txt` + `noindex` meta for the private instance.

## Next — Phase 2

- `api/_keys.ts` (`resolveKeys`: env + `x-ae-keys` overrides), `/api/test`, `/api/models`.
- Provider adapters: Anthropic (dual auth headers, default `https://true-sota.com`),
  OpenAI-compatible, Gemini, Deepgram, Pexels, Pixabay, Flickr, NASA.
- Settings: real key inputs, show/hide, Test with latency, connected/not-connected pills,
  clear override; drag-to-reorder AI cascade persisted in localStorage; vision model picker.
- Add `maxDuration: 300` for `api/ai.ts` when that function lands in Phase 4.

## Known issues / notes

- Uploads, storage, generation and export are intentionally non-functional placeholders
  until Phases 3–11. Buttons that belong to later phases show a clear toast.
- `api/_auth.ts` starts with `_`; it is a helper module, not a public endpoint.
- No test runner yet. The Phase 1 auth checks ran from a throwaway harness in the OS temp
  folder; Phase 2 should promote them to a committed `npm run test:api` script alongside the
  provider tests.
- `npm install` reports dev-tooling audit warnings and npm 11 blocked esbuild's postinstall;
  the production build is unaffected (verify with `npm run build`).
