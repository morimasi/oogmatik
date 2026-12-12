# Governance and Security Hardening Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** P0 and P1 risks to be reduced with public legal and SEO surfaces, a public product landing state, protected AI configuration, and lower-risk user experience defaults.

**Architecture:** Keep the existing Vite/Firebase application and Vercel API boundary. Public pages remain static in `public/` or React routes, while all Gemini credentials stay server-only in Vercel environment variables. Reuse existing privacy and AppError utilities; do not add a separate consent database until the current flows have a single consent record model.

**Tech Stack:** React 19 + TypeScript strict + Vite + Vercel Serverless + Gemini 2.5 Flash-compatible routing + Firebase + Vitest

## Task 1: Add a red test for public API-key exposure

**Files:**
- Create: `tests/governanceConfig.test.ts`
- Modify: `vite.config.ts`

- [x] Step 1: Add a test that reads `vite.config.ts` and rejects browser definitions for Gemini/API secret variables.
- [x] Step 2: Run `npm run test:run -- tests/governanceConfig.test.ts` and verify it fails.
- [x] Step 3: Remove `process.env.API_KEY` from the Vite `define` block while retaining public Firebase configuration.
- [x] Step 4: Run the test and verify it passes.

## Task 2: Add public robots and sitemap surfaces

**Files:**
- Create: `public/robots.txt`
- Create: `public/sitemap.xml`
- Modify: `vercel.json`

- [x] Step 1: Add a test that expects `robots.txt`, `sitemap.xml`, and public static rewrites to be present.
- [x] Step 2: Run the test and verify it fails.
- [x] Step 3: Add crawl rules and an indexable sitemap, plus static `/robots.txt` and `/sitemap.xml` handling through existing Vercel rewrite policy.
- [x] Step 4: Run the test and verify it passes.

## Task 3: Add minimum KVKK, privacy, cookie, and terms surfaces

**Files:**
- Create: `public/gizlilik.html`
- Create: `public/cerez-politikasi.html`
- Create: `public/kullanim-sartlari.html`
- Create: `public/kvkk-aydinlatma.html`
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/pages/LoginPage.tsx`

- [ ] Step 1: Add a component or source test checking that public navigation links resolve to real legal pages.
- [ ] Step 2: Run the test and verify it fails.
- [ ] Step 3: Add four accessible Turkish legal pages with minimum disclosure of controller, purpose, data categories, retention, third-country transfer, rights, and security contacts.
- [ ] Step 4: Wire the landing and login pages to these pages and rerun the test.

## Task 4: Improve public discovery and brand consistency

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/pages/LoginPage.tsx`
- Modify: `index.html`

- [ ] Step 1: Add a routing test that expects `/` to show public landing for unauthenticated users and `/?login=true` to show login.
- [ ] Step 2: Run the test and verify it fails.
- [ ] Step 3: Make unauthenticated `/` public, preserve login via `/?login=true`, use the `bdmind` name consistently, and add canonical/OG/Twitter metadata.
- [ ] Step 4: Add working pricing, feature, and legal links. Rerun the test.

## Task 5: Add accessible login and reduced-motion defaults

**Files:**
- Modify: `src/pages/LoginPage.tsx`
- Modify: `index.html`
- Test: `tests/governanceConfig.test.ts`

- [ ] Step 1: Add a test for visible text contrast, reduced-motion media query, and absence of global `body filter`.
- [ ] Step 2: Run the test and verify it fails.
- [ ] Step 3: Remove pulsing orbs and global body saturation; raise login copy contrast and font size; respect `prefers-reduced-motion`.
- [ ] Step 4: Rerun the test and verify it passes.

## Task 6: Clarify screening and consent language

**Files:**
- Modify: `src/components/Screening/ScreeningIntro.tsx`
- Modify: `src/components/ScreeningAssessment/panels/NewScreeningPanel.tsx` if present
- Create: `tests/screeningDisclaimer.test.ts`

- [ ] Step 1: Add a test ensuring every screening entry exposes "tıbbi tanı değildir", scope as education, and explicit continuation consent.
- [ ] Step 2: Run the test and verify it fails.
- [ ] Step 3: Centralize the warning copy and ensure AI analysis is labeled educational guidance, not diagnosis.
- [ ] Step 4: Rerun the test and verify it passes.

## Task 7: Verify server-side AI key and privacy boundaries

**Files:**
- Modify: `vite.config.ts`
- Modify: `api/generate.ts`
- Test: `tests/aiKeyBoundary.test.ts`

- [ ] Step 1: Add a test that rejects client source references to `GEMINI_API_KEY`, `GOOGLE_API_KEY`, or `API_KEY` and checks `/api/generate` uses environment-only keys.
- [ ] Step 2: Run the test and verify it fails if a client key reference exists.
- [ ] Step 3: Remove browser secret definitions and ensure direct client-side AI calls are routed through existing server endpoints or explicitly gated.
- [ ] Step 4: Run the test and relevant API tests.

## Task 8: Final validation

- [ ] Run `npm run test:run`
- [ ] Run `npm run build`
- [ ] Run `npm run lint`
- [ ] Inspect `git diff --stat` and final changed files
