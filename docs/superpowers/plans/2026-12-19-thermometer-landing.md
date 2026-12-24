# Thermometer Official Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (chosen by user; NO Git commits/branches — Git skipped per user instruction). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the original, responsive, frontend-only official landing page for **Thermometer** at `/`, plus `/app` placeholder, `/privacy` notice, and `*` 404 route.

**Architecture:** React 19 + TypeScript + Vite + Tailwind CSS v4 + `lucide-react` + `react-router-dom`. Modular separation between `src/modules/landing/`, `src/modules/study-app/`, and `src/shared/` with thin routing in `src/app/App.tsx`. Self-hosted `Manrope` and `Geist Mono` fonts, CSS custom-property tokens in `src/shared/styles/tokens.css`, co-located `.styles.ts` constants for layout classes, and strictly frontend-only sample state.

**Tech Stack:** React, TypeScript (strict), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `react-router-dom`, `@fontsource-variable/manrope`, `@fontsource-variable/geist-mono`, Vitest + React Testing Library + `jsdom`.

**Spec:** [2026-12-19-thermometer-landing-design.md](file:///c:/Users/Admin/Desktop/All_Folders/project-thermometer/docs/superpowers/specs/2026-12-19-thermometer-landing-design.md)

## Global Constraints

- Frontend-only: zero backend, authentication, database, tracking scripts, analytics, or advertisements.
- No Git operations (`git init`, branches, commits, or diffs) — user will handle Git later.
- Product name `Thermometer` lives in a single constant (`SITE_CONFIG.name`) for easy renaming.
- Assets stay untouched in `public/images/underwater-hero.jpg` and `public/images/hourglass.png`; `underwater-hero.jpg` is hero backdrop only; `hourglass.png` is separate with non-destructive seamless dark dissolve (no hard rectangular box).
- No fake Download button, no invented social accounts/contact details/external links, no claiming planned features are live.
- Use `lucide-react` icons only.
- Respect `prefers-reduced-motion: reduce`; compositor-only animations (`transform`, `opacity`).
- Zero inline `style={{...}}` sprawl where Tailwind/CSS classes belong (only dynamic CSS custom properties or mask/progress values if genuinely dynamic).

## Review Focus

1. `hourglass.png` edge blending across desktop (1440px), tablet (768px), and mobile (390px) — the opaque `#694721` bottom-left corner must never appear as a hard rectangle.
2. Mobile menu keyboard & focus behavior — `Escape` closes the drawer, focus returns to the trigger button, body scroll restores cleanly on close/unmount, and navigation links scroll or route properly.
3. FAQ accordion accessibility & rapid toggling — every trigger has matching `aria-expanded` / `aria-controls` / `id` region, works via Enter/Space, and never breaks with zero or multiple open items.
4. Route & anchor navigation — `/app` renders the clearly labeled placeholder (not a fake dashboard), `/privacy` renders the zero-tracking notice, `*` renders branded 404 with link back to `/`, and hash links from `/app` or `/privacy` return cleanly to `/#section`.
5. `prefers-reduced-motion: reduce` and narrow `390px` viewport — tagline reveal and section reveals remain fully legible at `opacity: 1`, and zero horizontal overflow occurs on any section.

---

### Task 1: Project Scaffold, Config & Design System Tokens

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/favicon.svg`
- Create: `src/main.tsx`, `src/test/setup.ts`
- Create: `src/shared/styles/tokens.css`, `src/shared/styles/index.css`
- Create: `src/shared/utils/cn.ts`, `src/shared/constants/site.ts`
- Create: `src/shared/constants/site.test.ts` (smoke + config invariant test)

- [ ] **Step 1:** Initialize `package.json` and install dependencies locally via `npm install` (no global installs): `react`, `react-dom`, `react-router-dom`, `lucide-react`, `@fontsource-variable/manrope`, `@fontsource-variable/geist-mono`, plus dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.
- [ ] **Step 2:** Create `vite.config.ts` (React + Tailwind v4 + Vitest `jsdom` config), `tsconfig.json` (`strict: true`, `@/*` path alias), `index.html` (semantic meta tags, branded SVG favicon, dark theme color `#040708`), and `public/favicon.svg`.
- [ ] **Step 3:** Create `src/shared/styles/tokens.css`, `src/shared/styles/index.css`, `src/shared/utils/cn.ts`, and `src/shared/constants/site.ts`.
- [ ] **Step 4:** Write and run failing-then-passing smoke test (`cn` + `SITE_CONFIG` + `test-driven-development` verification).

### Task 2: Shared UI Primitives, Layout (Navbar, Footer) & Routing Shell

**Files:**
- Create: `src/shared/ui/ThermometerLogo.tsx`, `src/shared/ui/Button.tsx`, `src/shared/ui/Container.tsx`, `src/shared/ui/SkipLink.tsx`, `src/shared/ui/SectionReveal.tsx`, `src/shared/ui/index.ts`
- Create: `src/shared/layout/Navbar.tsx`, `src/shared/layout/Navbar.styles.ts`, `src/shared/layout/Footer.tsx`, `src/shared/layout/index.ts`
- Create: `src/modules/study-app/pages/study-app-entry/study-app-entry.tsx`, `src/modules/study-app/pages/study-app-entry/index.ts`, `src/modules/study-app/index.ts`
- Create: `src/modules/legal/pages/privacy/privacy.tsx`, `src/modules/legal/pages/not-found/not-found.tsx`, `src/modules/legal/index.ts`
- Create: `src/app/App.tsx`, `src/app/App.test.tsx`

- [ ] **Step 1 (RED):** Write failing tests in `src/app/App.test.tsx` verifying: navbar links, Launch Study navigates to `/app` placeholder (explicitly states study app is not yet built), Privacy route `/privacy`, unknown route renders 404 with link home, mobile drawer opens/closes with `Escape` and restores focus, SkipLink exists.
- [ ] **Step 2:** Run `npx vitest run` to confirm failure.
- [ ] **Step 3 (GREEN):** Implement shared UI primitives, Navbar, Footer, StudyAppEntryPage, PrivacyPage, NotFoundPage, and `src/app/App.tsx`.
- [ ] **Step 4:** Run `npx vitest run` and verify pass.

### Task 3: Typed Landing Data & Hero with Tabbed Product Preview

**Files:**
- Create: `src/modules/landing/data/features.ts`, `src/modules/landing/data/faq.ts`, `src/modules/landing/data/previews.ts`, `src/modules/landing/data/index.ts`
- Create: `src/modules/landing/components/ProductPreview.tsx`, `src/modules/landing/components/FocusPreview.tsx`, `src/modules/landing/components/SchedulePreview.tsx`, `src/modules/landing/components/AnalyticsPreview.tsx`
- Create: `src/modules/landing/sections/HeroSection.tsx`, `src/modules/landing/sections/HeroSection.styles.ts`
- Create: `src/modules/landing/sections/HeroSection.test.tsx`

- [ ] **Step 1 (RED):** Write failing tests checking hero headline, `underwater-hero.jpg` usage with alt/decorative semantics, `Launch Study` links to `/app`, `Explore Features` targets `#features`, NO Download button exists, and interactive Focus/Schedule/Analytics preview tabs switch content with proper `role="tablist"`/`aria-selected` keyboard navigation and realistic sample disclaimer.
- [ ] **Step 2:** Run Vitest to confirm failure.
- [ ] **Step 3 (GREEN):** Implement typed data modules, preview mockup components, and `HeroSection`.
- [ ] **Step 4:** Run Vitest to confirm pass.

### Task 4: Hourglass Interlude & Tagline Reveal

**Files:**
- Create: `src/modules/landing/components/HourglassFrame.tsx`
- Create: `src/modules/landing/components/TaglineReveal.tsx`
- Create: `src/modules/landing/sections/PhilosophySection.tsx`
- Create: `src/modules/landing/sections/PhilosophySection.test.tsx`

- [ ] **Step 1 (RED):** Write failing tests confirming `hourglass.png` renders with meaningful alt text inside the non-destructive masked obsidian frame, tagline contains at least two lines of words rendered individually with no content hidden when `IntersectionObserver` is absent or `prefers-reduced-motion: reduce` is active.
- [ ] **Step 2:** Run Vitest to confirm failure.
- [ ] **Step 3 (GREEN):** Implement `HourglassFrame`, `TaglineReveal`, and `PhilosophySection`.
- [ ] **Step 4:** Run Vitest to confirm pass.

### Task 5: Seven-Feature Asymmetric Showcase

**Files:**
- Create: `src/modules/landing/components/feature-visuals/FocusTimerVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/SmartScheduleVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/DistractionBlockerVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/FocusSoundsVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/AnalyticsVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/SessionHistoryVisual.tsx`
- Create: `src/modules/landing/components/feature-visuals/CustomizationVisual.tsx`
- Create: `src/modules/landing/sections/FeatureShowcaseSection.tsx`
- Create: `src/modules/landing/sections/FeatureShowcaseSection.test.tsx`

- [ ] **Step 1 (RED):** Write failing tests checking all 7 features render with distinct headings, availability status labels (none falsely marked `Available`), interactive client-side preview controls (focus mode tabs, blocker toggle preview, noise selector), and anchor IDs for footer feature links.
- [ ] **Step 2:** Run Vitest to confirm failure.
- [ ] **Step 3 (GREEN):** Implement the 7 visual mockups and the varied asymmetric `FeatureShowcaseSection`.
- [ ] **Step 4:** Run Vitest to confirm pass.

### Task 6: Free Forever, How It Works, FAQ & Final CTA

**Files:**
- Create: `src/modules/landing/sections/FreeForeverSection.tsx`
- Create: `src/modules/landing/sections/HowItWorksSection.tsx`
- Create: `src/modules/landing/sections/FaqSection.tsx`
- Create: `src/modules/landing/sections/FinalCtaSection.tsx`
- Create: `src/modules/landing/pages/landing/landing.tsx`, `src/modules/landing/pages/landing/landing.styles.ts`, `src/modules/landing/pages/landing/index.ts`, `src/modules/landing/index.ts`
- Create: `src/modules/landing/sections/LandingClosing.test.tsx`

- [ ] **Step 1 (RED):** Write failing tests checking `"100% Free. Always."` and all 5 pricing commitments, the 3 ordered How It Works steps, accessible expandable FAQ (`aria-expanded`, `aria-controls`, Enter/Space toggle, all 5 required questions), Final CTA `/app` link, and zero fake social links/emails/download buttons.
- [ ] **Step 2:** Run Vitest to confirm failure.
- [ ] **Step 3 (GREEN):** Implement all four sections, wire `LandingPage` inside `src/app/App.tsx`.
- [ ] **Step 4:** Run Vitest to confirm pass.

### Task 7: Verification, Browser Inspection, Polish & Final Code Review

- [ ] **Step 1:** Run `npx tsc --noEmit`, `npx vitest run`, and `npm run build` — verify exit code 0 on all three.
- [ ] **Step 2:** Run dev server and inspect rendered site visually using the browser subagent / Playwright (desktop `1440×900`, tablet `768×1024`, mobile `390×844`): hero framing, `hourglass.png` edge blending, scroll sections, interactive tabs, FAQ accordion, `/app` navigation, `/privacy`, console errors, zero horizontal overflow.
- [ ] **Step 3:** Fix any visual/layout/a11y/edge-seam issues surfaced by the browser inspection (using `systematic-debugging` + TDD if behavior changes).
- [ ] **Step 4:** Run fresh `code-review-excellence` + `web-design-guidelines` baseline review via an independent subagent (no Git diff available — review `src/` files directly against spec & requirements).
- [ ] **Step 5:** Re-run `npx tsc --noEmit`, `npx vitest run`, `npm run build` after final edits (`verification-before-completion`).
- [ ] **Step 6:** Clean up any temporary servers and present final summary with exact verification evidence.
