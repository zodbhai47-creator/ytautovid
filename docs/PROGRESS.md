# PROGRESS

_Last updated: Phase 2 complete — October 2026_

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

### Phase 2 — Provider layer + real Settings
- **Server helpers:**
  - `api/_keys.ts` — provider registry (Anthropic, OpenAI-compatible, Gemini, Deepgram,
    Pexels, Pixabay, Flickr, NASA), env resolution, `x-ae-keys` parsing (8 KB cap, registered
    names only, trimmed values), and base-URL validation (HTTPS, no credentials/query/fragment;
    HTTP only with `AE_ALLOW_HTTP_BASE_URLS=1`).
  - `api/_http.ts` — 12 s bounded JSON client, `/v1` de-duplicating URL joiner, friendly HTTP
    status messages, provider-error detail extraction with key scrubbing.
  - `api/_ai-adapters.ts`, `api/_media-adapters.ts` — test + model listing per wire format.
    Anthropic sends both `x-api-key` and `Authorization: Bearer` so hosted and proxy endpoints
    work; Gemini uses `x-goog-api-key`; Deepgram uses `Token`; Pixabay/Flickr/NASA pass keys in
    the query and are still scrubbed from returned errors.
  - `api/_providers.ts` — dispatcher plus a five-minute model cache keyed by provider, base URL
    and a SHA-256 key fingerprint (changing any of them re-fetches).
  - `api/_rate-limit.ts` — fixed-window limiter (tests 40 / 10 min, models 80 / 10 min per IP).
- **Endpoints (all behind `requireAuth`):**
  - `GET /api/providers` — per-provider `keySource` (`env`/`override`/`none`), effective
    `baseUrl`/`baseSource`, `requiresKey`, `configured`. Never returns key material.
  - `POST /api/test` — cheapest authenticated call; returns `ok`, `latencyMs`, detail, or a
    readable failure (`ok: false` with HTTP 200 so the UI can explain it).
  - `POST /api/models` — normalized `{id,label}` lists; `supported: false` for pure media
    sources; Deepgram returns its static model list.
- **Client:**
  - `src/lib/keys.ts` — localStorage override store with cross-tab sync; `src/lib/api.ts`
    attaches the JSON `x-ae-keys` header to every same-origin call.
  - `src/hooks/useProviderData.ts` — provider status + parallel model fetching, refreshed when
    overrides change; `src/hooks/useLocalState.ts` — validated JSON preferences.
  - Provider cards: masked key with show/hide, saved-override vs server-key vs unconfigured
    pill, Save/Clear, collapsible base URL override with the effective URL, Test with latency
    and inline failure text (auto-saves dirty edits first), docs link.
  - AI cascade: rows with drag-and-drop and arrow buttons, enable switches, add/remove,
    free-text model inputs backed by `/api/models` datalists, reset to defaults, and a separate
    vision provider/model picker. Persisted as `ae.cascade.v1` / `ae.vision.v1`.
  - Footage sources show key readiness (Key ready / Needs key / Demo key / Keyless); Storage
    lists the saved override names and clears them through a confirm dialog.
- **Provider swapping:** every base URL is env-driven (Anthropic now defaults to
  `https://api.anthropic.com` instead of the temporary proxy) and can also be re-pointed from
  Settings without a redeploy.

## Deviations from the brief (intentional)

| Item | Brief | Actual | Why |
| --- | --- | --- | --- |
| React | 18 | 19.3 | Current `create-vite` default; all APIs used are compatible. |
| Vite / TS | (unspecified) / 5 | 8.3 / 6.0 | Current stable scaffold. Strict mode explicitly enabled. |
| Icons | lucide-react | same | — |
| Mono font | JetBrains Mono named | bundled via `@fontsource/jetbrains-mono` | Guarantees the timecode look offline. |
| `vercel.json` `maxDuration` | 300 for `api/ai.ts` | deferred | The function does not exist until Phase 4; referencing it now can fail deployment. |
| Provider cards | keyed services from the guide | 8 cards, including NASA | NASA appeared in the source list but had no key field; the adapter falls back to `DEMO_KEY`. |
| Base URL control | environment only | environment + optional per-browser override | Providers are expected to change when a plan ends; re-pointing should not require a redeploy. Overrides are allowlisted, HTTPS-only and validated server-side. |
| Function limits | 300 s for AI | 30 s for `api/test.ts` and `api/models.ts` | Both are bounded by a 12 s upstream timeout; default duration is plenty. |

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
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines (at Phase 1
  close the largest was `src/pages/StylesPage.tsx` at 236). Page-level composition lives in
  `components/dashboard/`, `components/editor/` and `components/settings/`.
- **Settings deep links:** `?tab=providers|cascade|sources|storage` is the source of truth,
  so a tab can be bookmarked or linked from elsewhere; `providers` stays on a clean URL.

Fixes made during QA: project-grid `items-start` alignment; editor inspector scroll region;
modal focus trap + focus restore; `Toggle` `hideLabel` for icon-only switches; muted/faint
text tokens raised to WCAG-safe contrast (`#9A9AAF` / `#808096`); decorative "empty" lane
labels removed; toast container exposed as a labelled region; login wrapped in `<main>`;
`robots.txt` + `noindex` meta for the private instance.

## How to verify Phase 2

1. Run with the API runtime (`npx vercel dev`) and set at least one provider key in `.env.local`.
2. Settings → Providers: the card shows **Server key**; **Test** returns a latency and a model
   detail. Paste a deliberate typo, save, test → **Test failed** with a 401 explanation; **Clear**
   falls back to the server key.
3. Expand **Base URL**, enter an HTTPS gateway, save → the effective URL updates and Test uses it.
4. Settings → AI cascade: drag a row (or use the arrows), disable one, add an entry, change the
   vision model, reload → the order and choices persist; configured providers fill the model
   suggestions.
5. Settings → Storage → **Clear all overrides** → confirm; the saved list empties and the
   original server keys apply again.
6. `npm run build` must finish with zero type errors.

### Verification evidence (Phase 2)

- **API harness:** 47/47 checks passed against bundled handlers with mocked `fetch` and
  `req`/`res` — override parsing (JSON, unknown names, oversize), env fallback precedence,
  HTTPS/credential/query base-URL rejection, `/v1` join rules, auth on every endpoint,
  provider status never leaking keys, missing-key and unknown-provider errors, dual Anthropic
  headers, friendly 401/network/timeout messages, upstream-detail redaction, rate limiting,
  model normalization (Anthropic/OpenAI/Gemini prefix + method filtering), cache hits,
  Deepgram static models, and media `supported: false`.
- **Browser flow (CDP, seeded overrides):** Test on Anthropic → `Connected · 412 ms` with the
  model detail and “Browser override” label; Test on Pexels → `Test failed` with the 401
  explanation and redacted detail; Storage clear → confirm dialog, `localStorage` removed and
  `0 saved`; cascade move-up persisted, switch persisted (`5/6 on`), reset restored defaults
  with a toast.
- **Visual QA:** 1600×1100 captures of Providers (fresh + seeded overrides), AI cascade,
  Footage sources and Storage; 390 px device-emulated captures of Providers and Cascade
  (2× DPR). No horizontal page overflow at 390; cascade rows stack to handle/provider,
  model, then actions; tabs scroll horizontally when narrow.
- **Build/lint:** `npm run build` passes (`tsc -b && vite build`); oxlint reports no new
  correctness issues (only the pre-existing effect/export warnings).
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines; the largest is
  `src/components/settings/CascadePanel.tsx` at 281, after the vision picker moved into
  `VisionPanel.tsx`.

## Next — Phase 3

- Awaiting sign-off. Then continue with the project/upload pipeline from the build guide
  (project store, local IndexedDB persistence, real provider-backed generation wiring in the
  phase where it belongs).
- Add `maxDuration: 300` for `api/ai.ts` when that function lands in Phase 4.
- Promote the throwaway auth/provider harnesses into a committed `npm run test:api` script
  (needs a bundled TS test entry; see Known issues).

## Known issues / notes

- Uploads, storage, generation and export are intentionally non-functional placeholders
  until Phases 3–11. Buttons that belong to later phases show a clear toast.
- `api/_auth.ts` starts with `_`; it is a helper module, not a public endpoint.
- No committed test runner yet. Phase 1 auth (17 checks) and Phase 2 provider checks (47)
  ran from throwaway esbuild harnesses in the OS temp folder. Promoting them needs a bundled
  TS test entry so Node can resolve the extensionless API imports — planned alongside Phase 3.
- A provider may be unreachable from the deployment region (for example a proxy that only
  allows certain IPs). The Test button reports the transport failure rather than guessing.
- `npm install` reports dev-tooling audit warnings and npm 11 blocked esbuild's postinstall;
  the production build is unaffected (verify with `npm run build`).
