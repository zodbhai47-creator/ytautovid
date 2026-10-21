# PROGRESS

_Last updated: Phase 10 complete — October 2026_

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

### Phase 3 — Projects + upload ingest
- **Local database:** `src/lib/db.ts` — IndexedDB v1 with `projects`, `assets` and `blobs`
  stores. Projects keep asset refs; raw files live under their asset id. Deleting a project or
  file removes both rows and blobs in one transaction. `navigator.storage.persist()` is requested
  on the first upload, and quota/private-mode failures return actionable messages.
- **Ingest:** `src/lib/mediaProbe.ts` + `src/lib/ingest.ts` — validates MP4/MOV/WebM (and audio
  for voiceovers, 4 GB cap), reads duration/resolution through a hidden `<video>`/`<audio>`,
  seeks ~10% in (max 0.5 s) for a 480 px JPEG thumbnail, then stores the original blob and
  metadata. A mid-ingest failure rolls the whole project back, including blobs.
- **Project model:** the brief's `Project`/`AssetRef` contracts are unchanged. The ingest
  summary (file count, footage duration, resolution, thumbnail) lives in
  `project.pipeline.ingest.data`; voiceover audio is a separate asset and never inflates the
  footage duration. The nine pipeline steps start as `todo`, with `ingest` set to `done`.
- **Dashboard:** real project cards + stats (projects, exports, `navigator.storage` usage,
  built-in styles), recent projects, cascade delete and a create dialog with name, mode, style,
  optional voiceover, removable file rows and inline ingest progress/errors.
- **Library:** search, sort, status filters with live counts, per-card delete and the real
  storage meter. Cards stay readable at 390 px and expose delete on touch.
- **Project page:** cover frame + source list, local playback modal, add footage/audio, remove
  file, inline rename, delete project, and pipeline progress driven by stored status.
- **Styles:** `src/lib/stylePresets.ts` holds the eight stable ids/aspects used when creating a
  project; Style Studio itself stays presentational until Phase 10.

### Phase 4 — Transcription, AI director, B-roll and draft preview
- **Server endpoints (all authenticated):**
  - `POST /api/deepgram-token` exchanges `DEEPGRAM_API_KEY` for a five-minute Deepgram token
    (`POST /v1/auth/grant`). The browser then uploads the extracted WAV straight to Deepgram, so
    audio never hits the serverless body limit. Rate limit: 30 / 10 min per IP.
  - `POST /api/ai` runs a bounded provider cascade for text or vision. It accepts at most six
    public thumbnails (or data URLs), fetches and inlines them server-side with size/redirect/
    private-host checks, and returns HTTP 200 with `{ ok: false, attempts }` when every provider
    fails. Rate limit: 50 / 10 min per IP.
  - `POST /api/footage` searches eight sources independently (Pexels, Pixabay, Flickr, NASA,
    Openverse, Wikimedia, Internet Archive, LOC), normalizes and ranks the merge, and caps it at
    24 candidates. Source failures are reported per source, not fatal. Rate limit: 90 / 10 min.
  - `vercel.json` now sets `api/ai.ts` to 300 s, `api/footage.ts` to 60 s and the token endpoint
    to 30 s.
- **Browser pipeline (`src/lib/pipeline/`):**
  - `audio.ts` decodes the spoken source to mono 16 kHz WAV and stores the full track as a derived
    asset; `transcribe.ts` requests the token and posts the WAV directly to Deepgram `nova-3`
    with word timestamps.
  - `cuts.ts` removes configured filler words and silences, rewrites the cut WAV, and maps only
    kept words to the new timeline. Filler removal now forces a real cut even when the filler sits
    mid-phrase (the first QA pass exposed that only removing it from captions left “um” audible).
  - `director.ts` uses the saved cascade (`claude-opus-4-6` → `claude-sonnet-4-6` →
    `claude-haiku-4-5` → Gemini) with transcript-aligned beats, three specific queries per beat
    and a strongest-visual hook in the first three seconds.
  - `search.ts`, `verify.ts`, `assemble.ts`, `validate.ts`: search, score the top six thumbnails
    0–10, require a winner ≥ 6, then build 1.2–5.5 s B-roll clips with no asset repeat inside
    60 s. Captions, grade, vignette, Ken Burns and the chosen look come from the style config.
    The saved `project.timeline` remains the source of truth; completed steps survive a reload
    and can be resumed or regenerated.
- **Draft preview (superseded in Phase 5):** the first player used the cut WAV as the audio master,
  muted video layers, synced B-roll source time, drew grade/vignette layers and word-highlighted
  captions, and exposed play/pause, seek, mute and fullscreen. Its DOM preview stage was replaced
  by the shared `renderFrame` canvas in Phase 5; manual editing is still read-only by design.
- **Project UI:** Generate/Regenerate, per-step status/detail, inline failures, derived-audio
  assets in the source list, and a Draft preview card on the project page. The editor route shows
  the generated timeline and the same preview.
- **Security:** keys stay in env/localStorage overrides on the server boundary; the only direct
  browser provider call is the token-authorized Deepgram upload. `/api/ai` and `/api/footage`
  fail soft with readable errors. `AE_ALLOW_PRIVATE_IMAGES=1` exists only for the local test
  harness and is documented as never-for-production.

## Deviations from the brief (intentional)

| Item | Brief | Actual | Why |
| --- | --- | --- | --- |
| React | 18 | 19.3 | Current `create-vite` default; all APIs used are compatible. |
| Vite / TS | (unspecified) / 5 | 8.3 / 6.0 | Current stable scaffold. Strict mode explicitly enabled. |
| Icons | lucide-react | same | — |
| Mono font | JetBrains Mono named | bundled via `@fontsource/jetbrains-mono` | Guarantees the timecode look offline. |
| `vercel.json` `maxDuration` | 300 for `api/ai.ts` | 300 s AI, 60 s footage, 30 s token/test/models | The long cascade needs room; the smaller endpoints stay bounded by their upstream timeouts. |
| Provider cards | keyed services from the guide | 8 cards, including NASA | NASA appeared in the source list but had no key field; the adapter falls back to `DEMO_KEY`. |
| Base URL control | environment only | environment + optional per-browser override | Providers are expected to change when a plan ends; re-pointing should not require a redeploy. Overrides are allowlisted, HTTPS-only and validated server-side. |
| Project state | zustand | repository modules + React hooks | No cross-page timeline state exists yet; zustand is introduced with editor undo/redo in the editor phase. |
| Upload cap | (guide copy says 4 GB) | 4 GB enforced before ingest | Fails fast with a readable message instead of half-writing a blob. |
| Font payload | Montserrat + JetBrains Mono | Latin subsets only | Keeps the offline font bundle small; the interface and current copy are English. |
| Test images | public thumbnails only | `AE_ALLOW_PRIVATE_IMAGES=1` opt-in for the local harness | Lets the mock upstream serve 127.0.0.1 JPEGs; the default private-host/SSRF guard stays on in production. |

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

## How to verify Phase 3

1. `npm run dev` (with `VITE_DEV_BYPASS_AUTH=true`) or `npx vercel dev` → `/`.
2. Drop or browse an MP4/MOV/WebM. Choose a name, mode and style, add an optional voiceover,
   then **Create project**. Thumbnail, duration and resolution appear immediately.
3. Open the project: the cover is playable, the pipeline shows `Ingest` done (`1 / 9`), and the
   source list shows type, size, duration and resolution.
4. Add footage/audio, remove a file, rename the project, then reload — everything persists.
5. `/` and `/library` show the real card; filters and storage usage reflect it. Delete the
   project → confirm → the card disappears and storage drops (blobs are removed too).
6. Try a corrupt `.mp4` → the dialog explains that Chrome could not read it, and no project or
   blob is left behind.
7. `npm run build` must finish with zero type errors.

### Verification evidence (Phase 3)

- **Browser flow (CDP, fresh profile):** 26/26 checks passed against `npm run dev` with a real
  ffmpeg fixture (3 s 640×360 H.264 MP4 + 2 s WAV), uploaded through the hidden file inputs:
  - create dialog → project route; IndexedDB held 1 project / 1 asset / 1 blob; ingest `done`
    with a `data:image/jpeg` thumbnail, 640×360 and a 3 s duration;
  - voiceover added → 2 assets / 2 blobs, still 3 s footage duration;
  - inline rename persisted; dashboard card, stats and library filters updated; reload kept the
    project; 390 px emulation had no horizontal overflow;
  - delete removed the project, both assets and both blobs; a corrupt MP4 produced
    `Chrome could not read "bad.mp4"` and left zero rows;
  - no uncaught runtime errors or console errors.
- **Visual QA:** 1600×1100 captures of the create dialog, project page, dashboard and library;
  390×900 device-emulated dashboard and library. Project covers, status pills, source rows and
  touch-visible delete buttons render correctly.
- **Build/lint:** `npm run build` passes (`tsc -b && vite build`); oxlint reports no new
  correctness issues (only the pre-existing effect/export warnings).
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines (largest:
  `src/pages/ProjectPage.tsx` at 293, after the header and probe logic were split out).

## How to verify Phase 4

1. Set `DEEPGRAM_API_KEY`, at least one AI key (Anthropic preferred, Gemini for vision) and one
   footage source key in `.env.local`; run `npx vercel dev`.
2. Create or open a talking-head project with an MP4 that has speech, then press **Generate**.
3. Watch the pipeline reach `9 / 9`. Steps remain saved individually; a failure shows the exact
   provider/source message and can be retried without re-uploading.
4. Open **Draft preview**: the cut voice plays, B-roll starts in the first three seconds, captions
   highlight words, and filler words are absent from both captions and audio.
5. Reload → the timeline/preview persist. **Regenerate** → it rebuilds without duplicating source
   or derived assets. **Open editor** → the same timeline previews, editing stays read-only.
6. Confirm `/api/deepgram-token`, `/api/ai` and `/api/footage` reject unauthenticated calls and
   return readable `{ ok: false }` errors when a provider key is missing.
7. `npm run build` must finish with zero type errors.

### Verification evidence (Phase 4)

- **API harness:** 8/8 checks passed against bundled real handlers with a local mock upstream:
  missing/signed session, Deepgram token grant, director cascade (`anthropic/claude-opus-4-6`),
  fallback after a broken Anthropic base URL (`anthropic:false → gemini:true`), footage merge
  (24 candidates / 8 sources), all three queries retained, and vision scores
  `4,8,6,3,7,2` with a winner over 6.
- **Browser flow (CDP, fresh profile, production build):** 43/43 checks passed:
  - created and ingested a 3 s 640×360 talking-head fixture, then generated `9 / 9`;
  - transcript “This is a test **um** of …” was cut to 2.86 s in two spans; the filler was absent
    from the 10 kept words and the cut WAV was a stored derived asset referenced by the preview;
  - director returned one transcript-aligned beat with three queries; search hit all eight
    sources; Gemini scored the top six thumbnails and picked the score-8 candidate;
  - timeline had one 2.85 s B-roll clip starting at 0 (`srcIn 0.15`), three caption groups, a
    rebuilt main track and successful validation;
  - reload preserved the timeline; playback advanced to 1.36 s with a decoded remote B-roll video
    (`readyState 4`) and the caption “of the AutoEdit Studio”; seeking to 1.6 s worked;
  - the editor route showed the generated timeline/read-only notice; 390 px had no horizontal
    overflow and all actions stayed inside the viewport;
  - Regenerate returned to `ready` with 3 stored assets (2 derived) and one stock ref, with no
    duplicates; no uncaught runtime or console errors.
- **Visual QA:** 1600×1100 captures before generation, generated project, playback, seek and
  editor; 390 px project capture after the mobile grid/header fixes.
- **Build/lint:** `npm run build` passes (`tsc -b && vite build`); oxlint reports only the
  pre-existing effect/export warnings.
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines (largest:
  `src/pages/LibraryPage.tsx` at 289; all new Phase 4 files are smaller).

## Creation, model-id and source patch

- **New project is a modal first.** The dashboard button no longer opens a file picker. The modal
  has the name, talking-head/voiceover mode, style, a video drop/browse zone and a separate
  voiceover zone, each with its own accept filter. Video is required only for talking-head;
  voiceover requires audio and accepts no video at all.
- **Audio-only creation works end to end.** Dropping only audio on the dashboard auto-creates a
  voiceover project. The voiceover sets the timeline duration, source probing skips video, the
  audio is stored as its own asset, and the cut-list step is a recorded passthrough so the full
  narration remains the timing master. A video plus optional voiceover still uses the video
  runtime, and talking-head B-roll remains cutaways.
- **Free-text model ids everywhere.** Anthropic, OpenAI-compatible and Gemini cards now expose a
  Model ID input below Base URL, saved in `localStorage` under the existing allowlist
  (`ANTHROPIC_MODEL`, `OPENAI_MODEL`, `GEMINI_MODEL`). There is no validation or dropdown and the
  text is sent verbatim. **List models** calls `/api/models` and renders clickable suggestion
  chips; any custom id can still be typed. Provider-level ids take priority over cascade entries
  for that provider, while blank entries use the provider default. The cascade editor remains
  free-text on every row.
- **Footage source access is explicit.** Pexels/Pixabay show **Needs key** until configured;
  Flickr shows **Optional**; NASA, Wikimedia Commons, Internet Archive, Library of Congress and
  Openverse show green **Keyless · Auto-active** and have no key field.

### Verification evidence (patch)

- **Browser flow (Vite dev, CDP):** + New project opened the modal without a picker; both file
  inputs advertised the exact accepts (`.mp4/.mov/.webm` and `.mp3/.wav/.m4a/.ogg`); Create was
  disabled until a voiceover was added in voiceover mode; the resulting project had one audio
  asset, a 1 s ingest duration and the cut step labelled skipped. Dropping only a WAV on the
  dashboard created a second voiceover project automatically.
- **Model UI:** all three provider cards rendered a free-text model input with the requested
  examples, **List models**, and no dropdown. Saving `deepseek-v4.1-custom` wrote exactly
  `{"OPENAI_MODEL":"deepseek-v4.1-custom"}` to local storage.
- **Sources UI:** the rendered tab showed two **Needs key**, one **Optional** and five green
  **Keyless · Auto-active** rows with zero inputs.
- **Build/lint:** `npm run build` passes; oxlint reports only the pre-existing warnings.

### Phase 5 — Shared HyperMotion renderer
- **One renderer:** `src/lib/hm/renderFrame.ts` exposes
  `renderFrame(ctx, timeline, t, sources)`. It is a pure function of timeline time: main track,
  B-roll, look, then captions. Map and graphic renderers plug into the same ordered loop in
  Phase 6. The canvas clears to a dark cinematic backdrop when no video covers the frame.
- **Frame sources:** `FrameSource` is the decode boundary (`getFrame(assetId, srcTime)` plus
  optional `prepare`/`destroy`). `PreviewSource` pools one video/image per asset, plays active
  clips in real time, seeks while paused, preloads the next two upcoming clips and pauses unused
  videos. Phase 6 adds `ExportSource`, where MediaBunny supplies decoded samples through the same
  interface.
- **Motion:** `ease.ts` provides linear, cubic and exponential easing with an 8–14 frame default
  (`0.37 s`). `motion.ts` implements punch-in, zoom, pan, deterministic sine/cosine shake, Dutch
  angle and image Ken Burns. Every value is derived from `t`, so preview and export cannot drift.
- **Transitions:** `transitions.ts` implements cut, fade, dip-to-black, dip-to-white, slide-left,
  slide-up, whip, zoom-through, wipe and blur, with independent in/out handles and full-frame
  colour overlays for dips.
- **Look:** `look.ts` applies grade filters at video draw time, a soft-light tint gradient,
  vignette, a cached deterministic grain tile and 7% letterbox bars. Captions render after all of
  it.
- **Captions:** `captions.ts` draws the active group with the timeline `CaptionStyle`, hard cuts,
  max-word/max-character wrapping, line backgrounds, optional stroke/shadow, automatic font
  shrink and active-word colour. `Player` waits for the Montserrat face through
  `document.fonts.load()` before repainting.
- **Player:** `src/components/Player.tsx` replaces the DOM preview with a `<canvas>` scaled to fit,
  a canvas-resolution redraw loop, play/pause, scrub, timecode, mute, fullscreen, J/K/L shuttle
  and Space. The cut voice track is the audio master; drift is corrected while playing and video
  layers stay muted. A first frame is painted even when the tab is backgrounded.
- **Render lab:** `/dev/render` (auth-protected) plays a 22 s synthetic 1280×720 timeline with ten
  clips covering every transition plus punch-in, zoom, pan, shake, Dutch angle and Ken Burns. It
  exercises grade/tint, grain, vignette, letterbox, caption wrapping and word highlighting without
  any uploads.

### Verification evidence (Phase 5)

- **Render lab (CDP, headless Chrome):** 11/11 checks passed — 1280×720 canvas with an opaque
  first frame, all ten clips listed, no overflow at 1440 px or 390 px, play advances the clock,
  K pauses, J reverses at −2×, L resumes, scrubbing lands inside clip 4, and zero uncaught
  exceptions.
- **Generated project (CDP, production build):** 6/6 checks passed against the Phase 4 fixture:
  the preview is a real 1920×1080 canvas, all three sampled pixels were painted, playback advanced
  to 1.2 s, the timeline/read-only notice stayed intact, no desktop overflow and no uncaught
  exceptions. The canvas capture showed grade, active-word caption and controls over the source
  video.
- **Build/lint:** `npm run build` passes (`tsc -b && vite build`); oxlint reports only the
  pre-existing effect/export warnings (no new Phase 5 warnings).
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines; the largest files
  are `src/lib/ingest.ts` at 294 and `src/components/Player.tsx` at 290.

### Phase 6 — Graphics, animated maps + MediaBunny ExportSource
- **Graphics registry:** `src/lib/hm/graphics/` implements every `GraphicTemplate` in the timeline
  type — `lowerThird`, `kineticTitle`, `chapterTitle`, `quoteCard`, `statCounter`, `bulletList`,
  `timeline`, `barCompare`, `callout`, `progressBar`, `highlightBox`, `splitScreen`, `dateStamp`,
  `sourceTag` and `subscribeCta`. Templates use only `props`, the normalized `box` and local item
  time. One wrapper adds fade/slide/wipe/type entrances and fade/slide/wipe exits with
  `easeOutCubic`; wipe/type alone clip to the box, so pointers and callout labels can extend
  outside it. Accent colour comes from `props.accent` and all text stays inside the safe box.
- **Map layer:** `src/lib/hm/maps/` bundles `world-atlas` `countries-110m` and `land-110m` through
  `topojson-client` (no tiles, keys or remote requests). `d3-geo` provides mercator, naturalEarth
  and orthographic globe projections. Camera keyframes interpolate centre (shortest longitude)
  and zoom with `easeInOutCubic`; country fills use Natural Earth names; pins reveal with rings and
  labels; routes are great-circle arcs from `geoInterpolate` in solid or dashed variants. Themes:
  dark, light and parchment, each with its own route/pin accent.
- **Render order:** `renderFrame` now draws main → B-roll → maps → graphics → look → captions.
  Maps and graphics are read directly from timeline tracks and are pure functions of `t`.
- **ExportSource:** `src/lib/hm/exportSource.ts` uses MediaBunny `Input` +
  `CanvasSink` with `BlobSource` for IndexedDB files or `UrlSource` for stock assets. Images are
  loaded separately (including object URLs). `warm(assetId, srcTime)` decodes an exact frame,
  `warmTimelineFrame(timeline, t, lookahead)` pre-warms every active/upcoming visual clip,
  `getFrame` satisfies the existing synchronous `FrameSource` contract, and `failureFor`/`destroy`
  expose readable failures and release decoders/object URLs. Export loops await `warm` before
  `renderFrame`, so preview and export share one renderer.
- **Render lab:** `/dev/render` keeps the 22 s motion timeline and adds a 40.8 s graphics/maps tab
  with all 15 templates in 2 s slots and three 3.6 s map scenes (Mercator, Natural Earth, globe).
  The graphics underlay is a clean synthetic plate so overlays can be judged without uploads.

### Verification evidence (Phase 6)

- **Graphics/map contact sheet (CDP, Vite dev):** 18/18 sampled frames populated; every template
  and map changed the rendered frame (smallest contribution: progress bar at 6,453 pixels), and
  map layers changed all 921,600 pixels as expected for full-frame layers. Re-rendering all 18
  samples in reverse order produced identical frame hashes: deterministic, no order dependence.
- **ExportSource (CDP):** 6/6 checks passed with a real 3 s 640×360 H.264 fixture: `BlobSource`
  decoded frames at 0.5 s and 1.5 s (different frame signatures), synchronous `getFrame` returned
  the warmed canvases, `UrlSource` decoded at 2.0 s, a 200×100 image blob loaded through
  `loadBlob`, and `warmTimelineFrame` + `renderFrame` painted all sampled pixels. No decoder
  failure was reported; first warm took 67 ms.
- **Render lab regression:** the graphics tab exposed 15 template cards + 3 map cards (21 cards
  including feature notes) with a 40.8 s range; seeking to 36 s rendered the Natural Earth scene,
  and playback/seek produced no console errors.
- **Build/lint:** `npm run build` passes (`tsc -b && vite build`); oxlint reports only the
  pre-existing effect/export warnings (no new Phase 6 warnings).
- **File-size rule:** every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines; the largest is
  still `src/lib/ingest.ts` at 294.

### Phase 7 — Generated graphics/maps + MP4/WebM export
- **Assembly integration:** `assembleTimeline` now asks the deterministic generators for overlays
  and maps, inserts them after main/B-roll, and reports counts in `AssembleData`. The track order
  stays `main → broll → maps → graphics`, matching `renderFrame`'s bottom-to-top draw order.
  Project, editor, timeline rail and pipeline surfaces show the resulting graphics/map counts.
- **Graphics generation:** `assembleGraphics.ts` + `graphicLayout.ts` turn plan cues into
  `kineticTitle`, `chapterTitle` (8+ beats), `lowerThird`, `statCounter`, `dateStamp`, `quoteCard`
  and `subscribeCta` items. Every style carries `graphicsDensity` (low/medium/high) and an
  `enabledGraphics` allowlist, so a minimal or podcast style stays sparse while explainers and
  finance get denser overlays. Candidate priority is deterministic; items need a 0.75 s breathing
  gap, stay inside the timeline, and use aspect-specific safe boxes. Density caps the count at
  approximately one overlay per 14 s / 8 s / 4.8 s, with a minimum target of two overlays for
  clips of 6 s+.
  `easeOutCubic` entrances/exits come from the existing Phase 6 motion layer.
- **Map generation:** `assembleMaps.ts` + `placeIndex.ts` detect the earliest country or city
  mention in each beat, de-duplicate scenes and emit up to three 2.8–5.25 s map items. The bundled
  gazetteer includes aliases (`USA`, `UK`, `UAE`, `Czech Republic`, etc.) and city pins. Maps are
  style-gated (`maps: false` for shorts, podcast clips and minimal), use style-specific projection
  and theme, highlight the matching Natural Earth country, and add dashed city-to-city routes when
  consecutive locations have pins. No tiles, network requests or API keys are involved.
- **Audio mixdown:** `audioMix.ts` schedules voice, optional music and SFX into a 48 kHz stereo
  `OfflineAudioContext`. Music gain ramps down over detected word ranges (attack/release from the
  timeline), SFX start at their cue times, and the result is peak-limited and approximately
  normalized toward the timeline's `normalizeLufs` target. Missing/undecodable assets become
  warnings instead of aborting the export.
- **MediaBunny export:** `exportVideo.ts` chooses `avc` + `aac` for MP4 or VP9 → VP8 → AV1 with
  Opus/Vorbis for WebM, checks browser encoder support, creates `CanvasSource` +
  `AudioBufferSource` tracks and a `BufferTarget`, and advances `renderFrame` one frame at a time.
  Every visual frame is warmed through `ExportSource` first. Progress reports preparation,
  rendering and finalization; `AbortSignal` cancels cleanly. QA caught that `new Quality(number)`
  is a qualitative-quality shorthand, not a bitrate; the export now uses
  `new Quality({ bitrate, bitrateMode })`, and actual file sizes match the estimate.
- **Export UI:** `ExportDialog` is lazy-loaded from the editor. It offers MP4/WebM, high/balanced/
  compact presets, a 1–30 Mbps bitrate slider, live size estimate, format dimensions/fps/duration,
  progress, cancellation, warnings, and explicit **Download again** and **Credits.txt** actions.
  The encoded blob is offered as an immediate download and is persisted in IndexedDB;
  `Project.exports` keeps the newest eight files. `deleteProject` now removes export blobs along with project assets, and
  pruning removes the oldest blob when the cap is exceeded. `credits.ts` lists every credited
  stock asset used by the timeline plus Natural Earth attribution.

#### How to verify Phase 7

1. Generate a project whose narration includes a number and a recognizable place (e.g. “New York
   welcomed 2 million people”). Open the editor: the rail reports graphics/maps, and seeking past
   `t=0` shows the overlay/map layers. `npm run dev` with `VITE_DEV_BYPASS_AUTH=true` can use any
   seeded ready project; no upload is required for `/dev/render`.
2. Click **Export**, choose MP4 or WebM, a quality preset and a bitrate, then export. Progress
   advances through rendering/finalization; **Cancel export** stops without adding an export.
3. On success the file downloads and the result remains available via **Download again**;
   **Credits.txt** downloads the attribution text. Reload the editor and export again to confirm
   the saved-export cap still holds.
4. `npm run build` must finish with zero type errors; `npm run lint` should show only the existing
   effect/export warnings.

### Verification evidence (Phase 7)

- **Assembly + generation (CDP, Vite dev):** a synthetic 16 s, four-beat plan produced 2 graphics
  and 3 maps; `renderFrame` comparisons at 0.5/2.9/9.5/11.5 s showed nonzero graphic contributions,
  and the sampled frame changed whenever a map scene was active. A 12 s `assembleTimeline` call
  returned tracks in `main, broll, maps, graphics` order with 2 maps and 2 graphics, plus matching
  `AssembleData` counts. A seven-style sweep emitted only allowed templates and every emitted box
  stayed inside the normalized frame.
- **Gazetteer:** all 62 country names in `placeIndex.ts` resolve through `world-atlas`
  `countries-110m`; a missing small-state entry found during QA was removed rather than left as a
  highlightless scene.
- **Export formats:** a 1280×720, 30 fps, 16 s fixture exported 480 frames. MediaBunny parsed the
  MP4 as `avc` + `aac`, 48 kHz stereo, duration 16 s, 6.2 MB at the balanced preset; WebM parsed as
  `vp9` + `opus`, 5.6 MB; compact MP4 was 4.2 MB against a 4.2 MB estimate. The first QA pass
  exposed the `Quality(number)` mistake as a 47 MB file; the explicit-bitrate fix was re-tested.
- **Audio:** the MP4's decoded audio was 16 s stereo with RMS −15.3 dBFS and peak 0.354 (non-silent,
  normalized). A synthetic voice/music/SFX mix measured exactly 12.0 dB of music ducking inside
  speech versus an open gap, a nonzero SFX band difference, and no warnings. Missing audio is
  represented as a warning, not a failed export.
- **Cancellation and persistence:** cancelling at 14% showed “Export cancelled. No file was saved.”
  and left `Project.exports` unchanged. A second run cancelled at 98% during finalization also
  rejected with `AbortError`, so a late cancel cannot still download or persist the finished file.
  Persistence tests confirmed the eight-file cap deletes the oldest blob, and deleting a project
  removes its export blobs. `credits.txt` included the seeded Pexels credit and the Natural Earth
  map attribution.
- **Console/build/lint:** a fresh editor tab opened the lazy export dialog with zero console errors.
  `npm run build` passes (`tsc -b && vite build`); `npm run lint` reports only the pre-existing
  effect/export warnings. Every `.ts`/`.tsx` in `src/` and `api/` is under 300 lines; the largest is
  still `src/lib/ingest.ts` at 294 (`assembleGraphics.ts` is 292).

### Phase 8 — CapCut-style advanced editor
- **Full-screen editor:** `/editor/:id` renders outside `AppShell` with an `EditorHeader`, left panel
  tabs (Media, Stock, Graphics, Maps, Text, Music, SFX, Captions), the shared Phase 5 player in the
  centre, an Inspector on the right and a multi-track timeline below. The timeline track order is
  Graphics, Maps, B-roll, Main, Captions, Voice, Music, SFX.
- **Timeline source of truth:** every edit mutates `Timeline` JSON through `editorStore` and
  `timelineOps`; preview and export still consume the same object through `renderFrame`.
  Track lock/hide/mute live in optional `Timeline.trackState`, so older projects load unchanged.
- **Navigation and selection:** Ctrl+wheel zooms, the ruler and draggable playhead seek, `N` toggles
  snapping to the playhead, clip edges and caption word boundaries, and clicking/Shift-clicking or
  marquee-dragging selects clips. Clips drag across compatible tracks, trim against source limits,
  split with `S`, delete with `Del`, ripple-delete with `Shift+Del`, duplicate with `Ctrl+D`, copy/
  paste, and undo/redo through a 200-step zustand history with gesture snapshots and 900 ms merge
  keys for continuous inspector edits.
- **Timeline rendering:** per-track headers expose lock/hide/mute; video clips show thumbnails and
  audio clips show decoded waveforms. `useTimelineMedia` owns thumbnail/audio decoding and renders
  through a scrollable, zoomable timeline shell.
- **Inspector:** transform, speed and volume; five motion skills (`punchIn`, `zoom`, `pan`, `shake`,
  `dutch`); in/out transitions; Ken Burns; graphic props, colours and entrance/exit animations; map
  projection, theme, camera keys, highlights, pins and routes; and timeline credits. Graphic/B-roll
  boxes can be dragged and resized directly on the player canvas, with toggleable safe-area guides.
- **B-roll workflow:** **Replace** opens Stock pre-filled with the beat's queries; **Re-pick with
  AI** reruns search and vision verification for that one beat and swaps only that clip.
- **Captions:** inline text editing re-splits word timings proportionally, groups can be merged or
  split, and a **Customize everything** drawer is reachable from the top bar and Captions tab.
- **Customize drawer:** CaptionStyle, Look, Pacing, Graphics and Audio sections with a live canvas
  preview, **Apply**, **Reset to style** and **Save as new style**. Apply updates timeline
  style/look/audio in one history step and persists policy values in optional
  `Project.styleOverrides`, including `maps`. Saved styles are local to this browser.
- **Persistence and safety:** the timeline autosaves to IndexedDB after a 2 s debounce and shows
  **Saved to device**; keyboard shortcuts ignore text inputs. `applyProject` records add/replace
  actions in history, while `replaceProject` remains the export-only update path.
- **File-size discipline:** `PlayerControls.tsx`, `TimelinePlayhead.tsx`, `CustomizeSections.tsx`,
  `customizeDraft.ts`, `editorStoreTypes.ts` and `editorHistory.ts` were extracted to keep every
  source file under 300 lines.

#### How to verify Phase 8

1. Open a ready project at `/editor/:id`. Confirm all eight tracks, panel tabs, inspector fields and
   the player are visible at desktop width, and that the timeline ruler/playhead seek.
2. Drag a clip across compatible tracks, trim an edge, split, delete, ripple-delete, duplicate,
   copy/paste and undo/redo. Try the same on a locked track (it must reject the edit).
3. Toggle snapping with `N` and drag a B-roll clip near a word boundary. Toggle safe guides and
   drag/resize a graphic or B-roll box on the canvas.
4. Press **Replace** on a B-roll clip: Stock opens with that beat's queries. **Re-pick with AI**
   must issue one search + verification pass and swap only that clip.
5. Edit a caption inline. Split/merge a group. Open **Customize everything**, change a section and
   watch the preview; **Apply**, then undo must restore the previous timeline in one step.
6. Wait two seconds and reload: the timeline and customizations persist. Export MP4/WebM and
   confirm the resulting file matches the customized preview.
7. `npm run build` and `npm run lint` must pass (lint retains only existing warnings).

### Verification evidence (Phase 8)

- **Editor layout:** verified `/editor/qa-phase8-editor` loaded all panel tabs, eight timeline
  tracks, inspector content, ruler seeking, Ctrl+wheel zoom, `N` snapping, safe guides and
  on-canvas move/resize.
- **Editing:** cross-track Main→B-roll drag, split, delete, ripple-delete, copy/paste, duplicate,
  undo and redo all passed. Locked B-roll rejected delete/split/drag; unlocking restored edits.
  Shift-click additive selection and group dragging retained the selected group.
- **Snapping:** a B-roll drag snapped to the caption word boundary at `3.48–6.88 s`; undo restored
  `3.20–6.60 s`. The draggable playhead moved to `2.00 s` (`52 px` at 100% zoom).
- **B-roll replace/re-pick:** Replace opened Stock with fallback prefilled queries. With mocked
  `/api/footage` and `/api/ai`, Re-pick sent the beat's three queries, received both thumbnails in
  verification, swapped in the verified candidate and showed the success toast.
- **Captions and customize:** inline caption edits re-split word timing proportionally; group
  split/merge worked; the drawer's sections, live preview, Apply, Reset to style, Save as new style
  and localStorage persistence all passed. Graphics overrides persisted, including
  `styleOverrides.maps`. Apply recorded a single undo step.
- **Persistence/export:** autosave wrote caption/timeline edits to IndexedDB after debounce and
  showed **Saved to device**. A customized 9.6 s timeline exported a 288-frame, 1920×1080, 1.2 MB
  MP4, persisted in IndexedDB with `Credits.txt` available.
- **Build/lint/size:** `npm run build` passes, `npm run lint` reports only pre-existing warnings, and
  every `src`/`api` `.ts`/`.tsx` file is under 300 lines (largest `editorStore.ts` at 295,
  `ingest.ts` at 294 and `ProviderCard.tsx` at 293).

### Phase 9 — Style Studio and reference learning
- **Style catalog:** `/styles` now ships eight complete `EditStyle` recipes — Documentary Clean,
  History Archive, YouTube Explainer, Fast Shorts, Podcast Clips, Cinematic Story,
  Business / Finance and Minimal. Each differs in pacing, B-roll density, graphic templates,
  camera motion, transition cycle, grade, texture, letterbox, caption size/position/case/box and
  music/SFX policy.
- **Schema and storage:** `styleSchema.ts` validates built-in, imported and AI-learned styles with
  zod. Built-ins stay read-only; editing one and saving creates a custom copy. Custom styles can be
  edited in place, renamed, duplicated, exported as `.json`, imported with validation, and deleted
  only after confirmation. Built-in ids can never be overwritten.
- **Editor and live preview:** the right-hand Style Studio edits every field across Pacing, Motion,
  Captions, Look, Graphics and Sound. A deterministic ten-second sample timeline is rebuilt on each
  change and rendered through the same `renderFrame` path used by preview/export. It exercises cuts,
  B-roll windows, punch-ins/zoom drift, transitions, grade, grain/vignette, letterbox, caption
  styling and the accent graphic. Live metrics show cuts, beat length, B-roll density, cutaways,
  caption size, case, position, motion and transitions.
- **Reference learning:** the **Learn from reference** drawer accepts MP4/MOV/WebM up to three
  minutes. It validates duration and dimensions, scans cut frequency on a 10 fps source-time grid
  while playing at 3×, samples eight evenly spaced frames, measures average RGB / colour temperature
  and uniform top/bottom letterbox bars, maps the nearest supported aspect, and combines the eight
  frames into one labelled 2×4 contact sheet. Only that contact sheet is sent to `/api/ai`.
- **AI style proposal:** the vision prompt includes the measured stats and demands one `EditStyle`
  JSON object. The response is parsed and checked with `LearnedStyleSchema`; one repair retry gets
  the schema errors before the analysis fails. The review drawer shows the measured stats, contact
  sheet, provider/model, a proposed-style preview and the complete JSON. The user can rename the
  proposal and must press **Save style** before it is persisted.
- **Pipeline integration:** `configFromStyle()` derives the existing flat pipeline config from any
  built-in or custom style. `styleMotions.ts` maps style camera/motion policy into main and B-roll
  clips, `styleTransition()` cycles the style's transitions, and the AI director prompt includes
  motion language, preferred transitions and director notes. Custom styles appear in the dashboard
  count and the new-project style selector.
- **Files:** new studio UI lives in `src/components/styles/`; full presets, sample timeline,
  reference sampling, cut scanning, pixel measurement, contact sheet, learning and file helpers live
  in `src/lib/styles/`. `StylesPage.tsx` stays under 300 lines after splitting the library, editor,
  preview and reference review.

#### How to verify Phase 9

1. Open `/styles` and confirm eight built-in cards. Select each and compare pacing, B-roll density,
   transition, grade, caption size and aspect in the live preview.
2. Change pacing, B-roll density, a camera toggle, a transition, caption size/case/position, grade,
   vignette/grain, letterbox, graphics, accent, music/SFX and director notes. The preview and metrics
   must update immediately.
3. Edit a built-in and **Save as custom**; confirm the original built-in is unchanged. Rename,
   duplicate, export, import and delete the custom copy. Cancel must preserve it; confirming delete
   must remove it. Confirm the custom style appears in **New project**.
4. Open **Learn from reference**, upload a clip under three minutes and keep the tab visible. Confirm
   cuts/min, shot length, aspect, colour temperature, letterbox and eight frames. Review the AI
   proposal and JSON, rename it and save; reload and confirm it persists.
5. Try a clip over three minutes: it must be rejected with the trim message. Switch away during
   analysis: the run is stopped with an explanation rather than saving an inaccurate style.
6. `npm run build` and `npm run lint` must pass; lint retains only warnings.

### Verification evidence (Phase 9)

- **Built-in variety:** a dynamic render of all eight presets at `4.9 s` produced eight distinct
  canvas hashes, aspect sizes `960×540` / `540×960`, caption sizes
  `52, 46, 58, 68, 60, 42, 54, 40 px`, cut counts `3–5`, cutaway counts `2–3`, grades
  `matte, vintage, punchy, warm, teal-orange, cool, none`, and transition cycles led by
  `fade, dip-black, slide-left, whip`. Every sample timeline was exactly `10 s`.
- **Live editing and CRUD:** editing a built-in copy changed the preview name, metrics from `3 cuts`
  to `5 cuts`, `52 px` to `64 px`, `4 words/card` to `UPPERCASE`, added a caption background and
  showed `PUNCHY` + `letterbox`. Saving created a custom id and preserved the built-in. Rename,
  duplicate, cancel-delete and confirm-delete all passed; delete returned selection to Documentary
  Clean. Export produced a 1,391-byte `qa-renamed-style.json` with the edited fields, and importing
  that file created a second custom style with a new id. Both custom styles appeared in
  `CreateProjectDialog`.
- **Reference measurements:** a 6 s 720×1280 test clip measured 2 cuts, 20 cuts/min, 2.00 s average
  shot, warm RGB 165/82/52, aspect 9:16, no letterbox, and eight sampled frames. A 6 s 640×360
  letterboxed clip measured 24.4% bars and 16:9. A 190 s clip was rejected by the three-minute cap.
  The generated contact sheet was 1280×360 with eight labelled cells and the expected colour plates.
- **AI validation and review:** a mocked `/api/ai` first returned `captions.size = 4`, which failed
  zod and triggered exactly one repair request; the second valid response reached the review with
  **repaired once after schema validation**, measured stats, contact sheet, full JSON and preview.
  A valid first pass shows **first pass valid**. Saving created a `9:16` custom style with the
  proposal's `2.2 s` beats, `80%` B-roll, 68 px captions, punchy grade and letterbox policy.
- **Pipeline:** `styleConfig()` returned the custom `9:16`, 2.05 s beat, 74% B-roll, 72 px captions,
  warm grade, punch-ins/shake/whip and `cut / whip / zoom-through / slide-up` transitions.
  `assembleTimeline()` with that config produced a `1080×1920` timeline whose four main clips used
  punch/zoom/shake motions and transitions `cut → whip → zoom-through → slide-up`.
- **Build/lint/size:** `npm run build` passes (`tsc -b && vite build`, 2,429 modules). `npm run lint`
  reports only warnings (no errors), including pre-existing effect/export warnings. Every `.ts`/`.tsx`
  in `src/` and `api/` is under 300 lines; the largest is `StylesPage.tsx` at 298.

### Phase 10 — Library, storage, deletion and final QA
- **Real Library data:** `useLibraryData` reads projects, flattens saved exports and computes the
  storage breakdown. The page keeps separate **Projects** and **Exports** scopes with live counts,
  name search, project-status or export-format filters, and newest/oldest/name/largest sorting.
  Project cards show source + export bytes; export cards show format, real encoded size, relative
  save time and their owning project.
- **Storage accounting:** IndexedDB is now version 2 with a `stock` store. `libraryStats.ts` totals
  uploads, generated speech assets, saved exports, cached stock bytes and the remainder reported by
  `navigator.storage.estimate()`. Export records now persist `size`; older records fall back to the
  stored blob so upgrades do not undercount. The meter, per-category rows and per-project sizes all
  come from these real readings.
- **Deletion and downloads:** `deleteProject` removes assets, project metadata and export blobs in
  one transaction. New `deleteExportRecord` removes one export and its blob without touching the
  project timeline or source media. The Library supports single delete, select mode, select-all,
  bulk delete, cancellation and a live confirmation summary. Library exports can be downloaded
  again from their stored blob. A failed partial bulk operation reports removed and failed counts.
- **Stock cache:** `resolveAssetBlob` and export source loading read stock media from IndexedDB
  before the network, then cache fetched files up to 32 MB per entry. Stock videos intentionally
  stay URL-streamed. **Clear stock cache** in the Library requires confirmation, reports the count
  and bytes reclaimed, and leaves projects, timelines and exports untouched. Settings links to the
  Library for this maintenance action.
- **Polish and states:** Library includes a dedicated storage panel, toolbar, bulk bar, export card,
  loading skeleton and tooltips. Empty, filtered-empty and error states are distinct; cards and
  icon actions have accessible names. Project cards gained selection overlays and real sizes.
- **Production /dev route:** `RenderLabPage` is loaded only when `import.meta.env.DEV` is true, so
  production removes both the `/dev/render` route and its lazy chunk. Development keeps the full
  motion, graphics and map lab.
- **Accessibility fixes from the audit:** added a section heading for providers in Settings, an
  accessible name for the Styles JSON import input, and `<main>` landmarks for every EditorPage
  loading/error/empty state.
- **File-size discipline:** Library state/actions live in `useLibraryController`,
  `useLibraryMaintenance` and `useLibraryData`; cards and panels live under
  `src/components/library/`; stats, filtering, export flattening and delete copy are separate
  `src/lib/library*.ts` modules. Every source file remains under 300 lines.

#### How to verify Phase 10

1. Open `/library` with existing projects. Confirm project/export counts, real sizes, and the
   storage meter categories (`Source media`, `Generated audio`, `Saved exports`, `Stock cache`,
   `Browser metadata`). Reload and compare with the browser's storage estimate.
2. Search by name, switch project filters (Ready/Drafts/Needs attention), switch to Exports and
   filter MP4/WebM, then try newest/oldest/name/largest sorting. Check empty and filtered-empty
   copy, and hover/focus the stock-cache tooltip.
3. Press **Select**, select several cards, cancel a delete, then confirm it. Verify counts, storage
   and cards update; confirm project deletion also removes its exports. Download a saved export and
   verify the toast; confirm a single export delete does not remove the project.
4. Seed or generate stock cache data, confirm the panel count, press **Clear stock cache**, cancel
   once, then confirm. The count and bytes must return to zero and projects must remain.
5. `npm run build` must pass, and `dist/assets/*.js` must contain no `Render lab` or `/dev/render`
   strings. In dev, `/dev/render` must still render its canvas.
6. Run Lighthouse accessibility against `/`, `/library`, `/styles`, `/settings`, a project page and
   the editor. All primary routes should score 100 after the Phase 10 landmark/label fixes.

### Verification evidence (Phase 10)

- **Four-fixture ingest:** imported a 60 s 1080×1920 talking-head clip (584,082 B), a 300 s 1280×720
  voiceover source trimmed to a 1,288,812 B `/m4a` for the voiceover workflow, a 120 s 1280×720
  podcast clip (908,092 B) and a 600 s 1920×1080 master (3,799,311 B). Project pages reported
  `1:00 / 5:00 / 2:00 / 10:00` and the correct dimensions; source rows reported 570 KB, 1.2 MB,
  887 KB and 3.6 MB.
- **Library:** initial state showed 4 projects and 4 exports. Source media totalled 6.3 MB, saved
  exports 2.4 MB and a seeded 4 KB stock entry. Search `podcast` returned one project; Drafts
  returned the 5 min voiceover project; Ready returned the other three; MP4 and WebM each returned
  two exports. Largest-first ordered exports 710 KB → 681 KB → 566 KB → 510 KB. Storage and card
  sizes updated after every deletion.
- **Export + download:** exported a 6 s, 180-frame 540×960 slice as MP4 (522,118 B) and WebM (681 KB).
  A second project produced a 710 KB MP4 in 15.6 s; a 640×360 16:9 project produced a 566 KB WebM in
  23.7 s. The Library download action loaded the stored blob, triggered the download path and showed
  **Download started** with no console errors.
- **Deletion:** single export delete removed the 10 min WebM and left three exports. Bulk delete of
  the 60 s WebM and 2 min MP4 left one 510 KB MP4; cancel left all three selected items intact.
  Bulk project delete removed the 10 min and 5 min projects, leaving two. Single project delete of
  the 60 s project removed its remaining export too; IndexedDB then contained exactly 1 project,
  1 asset, 1 blob and 0 stock entries, with 887 KB of source media and 0 B of exports.
- **Stock cache:** a seeded 4,096 B stock entry displayed **1 cached file · 4.0 KB**. The confirmation
  named the count and size; **Clear cache** produced **0 cached files · 0 B**, the success toast, and
  left the project/export data untouched.
- **Accessibility:** Lighthouse 13.5.0 initially scored Library and Dashboard 100, Project 100,
  Settings 98 (`heading-order`), Styles 94 (`label`) and Editor 98 (`landmark-one-main`). After the
  three fixes, `/`, `/library`, `/styles`, `/settings`, `/project/:id` and `/editor/:id` all score
  **100**. No console errors appeared during the Library, export or editor runs.
- **Build/lint/size:** `npm run build` passes (`tsc -b && vite build`, 2,440 modules, 1.58 MB JS /
  59.78 KB CSS before gzip). `npm run lint` reports only the existing hook/effect fast-refresh
  warnings and no errors. Every `src`/`api` `.ts`/`.tsx` file is under 300 lines; the largest is
  `StylesPage.tsx` at 299, followed by `editorStore.ts` at 295 and `ingest.ts` at 294.
- **Production route:** the built JS contains no `Render lab`, `/dev/render` or render-lab marker
  string. The development route still loaded its canvas and 22 s motion timeline with an empty
  console.

## Next — Phase 11

- Promote the throwaway browser/CDP checks into a committed Playwright or Node browser test runner
  with mocked provider endpoints, and run the full nine-step generation pipeline on the four
  fixtures in an environment with real keys. Add a final production auth/API smoke test and address
  the 1.58 MB entry-chunk size warning with route-level code splitting where it is worthwhile.

## Known issues / notes

- The OS-level download could not be captured by the automated browser harness: its download
  entries reported `failed` even when the encoded blob parsed correctly. Phase 10 verified the
  Library download path, blob load and **Download started** toast, but the saved file on disk still
  needs a manual check. The result panel keeps explicit **Download again** and **Credits.txt**
  buttons, and the blob is persisted locally.
- Export encoding depends on browser WebCodecs support. H.264 MP4 may be unavailable in some
  browsers; WebM (VP9/VP8 + Opus) is the fallback. `BufferTarget` holds the finalized file in
  memory, so very long or high-bitrate exports can consume significant RAM.
- Loudness normalization is approximate and peak-limited; it is not a certified LUFS measurement.
  Generated graphics currently use the seven templates listed above, not every registry template.
- Uploaded files live only in the current browser profile (IndexedDB). Clearing site data
  deletes them; there is no cloud sync. The 4 GB per-file cap and browser quota are enforced.
- `navigator.storage.estimate()` can lag IndexedDB compaction after a deletion, so the Library's
  **Browser metadata** row may temporarily include pages the browser has not reclaimed yet. The
  platform estimate is still shown as-is; tracked categories and per-project sizes are exact.
- Phase 10 browser QA used no provider keys, so the full nine-step AI generation pipeline was not
  rerun on the four fixtures. Ingest, project pages, editing, export, Library, storage, deletion and
  cache maintenance were exercised; Phase 4–9 evidence covers the provider-mocked pipeline.
- `api/_auth.ts` starts with `_`; it is a helper module, not a public endpoint.
- No committed test runner yet. Phase 1 auth (17 checks), Phase 2 providers (47), Phase 3 ingest
  (26), Phase 4 API (8), Phase 4 browser flow (43), Phase 5 render lab (11), Phase 5 project
  preview (6), Phase 6 renderer/export checks, Phase 7 export checks and the Phase 10 Library QA
  ran from throwaway browser/CDP scripts in the OS temp folder. Promoting them needs a bundled TS
  test entry so Node can resolve the extensionless API imports.
- A provider may be unreachable from the deployment region (for example a proxy that only
  allows certain IPs). The Test button reports the transport failure rather than guessing.
- `npm install` reports dev-tooling audit warnings and npm 11 blocked esbuild's postinstall;
  the production build is unaffected (verify with `npm run build`).
