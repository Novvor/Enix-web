# ENIX Studio 3.0 — Living Canvas Expansion · Continuation Status

- **Branch:** `feat/enix-living-canvas` (branched cleanly from `feat/enix-creative-reset @ 74ff805`)
- **Worktree:** `/Users/daniel/Code/Enix/.worktrees/enix-living-canvas`
- **Preserved Untouched:** `main`, `feat/enix-v3`, `feat/reestructuracion-comercial-2026`, `feat/enix-creative-reset`
- **Remote Push / Production Deploy:** Not executed (awaiting explicit owner authorization)

## Completed Batches

1. **Lote A — Foundation (`b78eef1`)**
   - Promoted Living Canvas to `/` with global `ExperienceLayout`, `SiteHeader` (transparent over home hero, Editorial Expertise Overlay, accessible full-viewport `MobileNavigation` with `Escape` close), and `SiteFooter`.
   - Fixed mobile `05b` Industries black screen via `gsap.matchMedia("(min-width: 961px)")` and responsive `.lc-scene` layout rules.
   - Compressed all 5 studio plates in `public/assets/plates/` by 65–74% (`138–244 KB`).
   - Extracted configurable `LivingShaderBackdrop.tsx`, unified tokens (`tokens.css`, `living-system.css`), and updated `SeoHead.astro` with symmetric `hreflang` (`es`/`en`/`x-default`).

2. **Lote B — Revenue Core (`39ce6bd`)**
   - Built distinct architectural compositions & interactive experiences for:
     - `/industries/` (*The Industrial Atlas* interactive 5-sector × 4-layer explorer) + `/industries/industrial/` + `/industries/education/`.
     - `/factory/` (*The Engineering Room* interactive 7-layer stack explorer) + **`/factory/agentic-systems/`** (*Beyond Chatbots. Intelligence in Action* with interactive 10-step simulation + honest NOVVOR Messaging status section).
     - `/growth/` (*The Growth Engine* 6-stage funnel + explicitly disclaimed hypothetical scenario modeler).
     - `/partners/` (*Your clients. Our engineering.* — high-contrast Travertine Bone hero + dark monolith + direct `LivingInquiryForm`, no mandatory Steve).
     - `/rescue/` (*From Broken to Built* — interactive Before/After comparator + 4-phase protocol).
     - `/sprints/` (Swiss sticky-rail catalog of all 6 Sprints with includes, exclusions, deliverables & prerequisites).
     - `/contact/` (redesigned direct conversion page).

3. **Lote C — Creative Depth (`17df94e`)**
   - `/experiences/`: live Three.js procedural parametric twisted architectural ribbon configurator (`ExperienceConfigurator3D.tsx`) with PBR materials, studio lighting moods, live torsion slider, drag-to-orbit, DPR capping, off-screen pause, `prefers-reduced-motion`, and non-WebGL fallback.
   - `/lab/`: filterable interactive ENIX Lab with Spatial Grid and Accessible List views.
   - `/work/`: honest verifiable archive separating ENIX own products, creative engineering builds, and B2B simulations (zero fabricated clients/metrics).
   - `/demos/` and `/demos/[slug]/`: restyled onto Living Canvas dark obsidian surfaces preserving all 3 interactive flows.

4. **Lote D — Intelligence & Annex 36 (`0ce6fe3`)**
   - Decoupled Steve behind `src/lib/assistant/providers/` (`types.ts`, `enix-provider.ts` default active, **`novvor-messaging-provider.ts`** implementing Annex 36 Web protocol: `POST /v1/chat/:widgetKey/sessions`, `POST /v1/chat/messages`, `GET /v1/chat/messages?after=0&limit=50`, `GET /v1/chat/stream?after=<sequence>` via `fetch` ReadableStream SSE + polling fallback, in-memory Visitor Bearer, `resumed` hydration, `sequence` + `clientMessageId` dedup, HTTP 401/429 handling, `AbortController` teardown, zero mid-turn auto-fallback).
   - Updated Steve commercial intelligence (`guided-engine.ts`, `assistant-guard.ts`, `catalog.ts`) for ENIX 3.0 divisions and direct human handoff without generic V1 filler.
   - Subtle honest signature in Steve: `Steve · ENIX Studio · Próxima integración con NOVVOR Messaging`.
   - Redesigned `/create-project/` (dark Living Canvas productivity theme), created `/opportunity-scan/`, and aligned `/studio/`, `/how-we-work/`, `/privacy/`, and `/404`.

5. **Lote E — International Parity, Insights, Tests & Visual QA**
   - Unified ES/EN pages (`/`, `/industries/`, `/factory/`, `/factory/agentic-systems/`, `/growth/`, `/partners/`, `/contact/` and their `/en/*` twins) through shared components so **both languages share the exact same layout and interactive features** (only language changes), with neutral international positioning (removed Chile/Latin America references from user-facing copy) and transparent home header.
   - Added `/insights/` editorial publication with 3 substantive technical-commercial articles.
   - Expanded automated tests from 64 to **74 passing tests** (`tests/novvor-messaging-and-v3.test.ts` covering Annex 36 protocol invariants + Steve 3.0 intents).

## Verification Summary

- `npm run check`: **0 errors, 0 warnings**
- `npm test`: **74 / 74 tests passing**
- `npm run build && npm run test:seo`: **57 pages audited, 50 indexable in sitemap, 7 noindex (`/create-project/`, `/404`, `/playground/*`), 0 SEO errors**
- Live Chromium visual QA (`http://127.0.0.1:4325`): verified `1920×1080`, `1440×900`, `390×844`, and `360×800` with 0 console errors, 0 failed network requests, 0 mobile horizontal overflow, bright/legible mobile Industries scene, live 3D configurator, and verified contrast fix for `/create-project/`.

## Known Limitations / Pending External Authorization

- **Menssage (NOVVOR Messaging) Preview & Staging Accreditation:**
  - `SteveLiveDrawer` and the Home Hero bar are now wired to `NovvorMessagingProvider` (Web Chat v1 contract: `POST /v1/chat/:widgetKey/sessions` -> `{ visitorId, token, resume, resumed }`, `POST /v1/chat/messages` `{ text, clientMessageId }` -> `{ messageId, duplicate }`, `sender`/`direction` mapping `human` -> **Equipo ENIX**, `agent` -> **Steve**, optimistic reconciliation, strict same-conversation retry guard, zero email form & zero silent fallback in Menssage mode).
  - Remains disabled by default (`PUBLIC_STEVE_PROVIDER=enix`) until Preview is configured on both sides:
    1. **ENIX Preview (`vercel.json` + env):** add the exact Menssage API origin to `Content-Security-Policy` `connect-src 'self' <EXACT_MENSSAGE_ORIGIN>` and set `PUBLIC_STEVE_PROVIDER=novvor-messaging`, `PUBLIC_NOVVOR_API_BASE`, and `PUBLIC_NOVVOR_WIDGET_KEY` (public widget key only).
    2. **Menssage Channel CORS:** allow only the exact Preview origin; keep `https://enix.studio` disabled until explicit authorization.
- **Physical Safari / iOS device verification:** Live visual QA ran in Chromium; real iOS Safari / macOS Safari hardware verification remains recommended prior to production rollout.
- **Production deployment:** Pending explicit owner sign-off to merge/deploy.
