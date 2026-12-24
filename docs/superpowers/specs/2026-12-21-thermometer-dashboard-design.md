# Thermometer Study Dashboard — Design Spec & Assumptions

Date: 2026-12-21
Scope: `/app` full-screen local-first study dashboard (Milestone 1–7). Landing page `/` remains untouched.

## Core Decisions & Reversible Assumptions

1. **Sub-routing under `/app`:** Uses nested React Router routes (`/app`, `/app/break`, `/app/analytics`, `/app/schedule`, `/app/music`, `/app/themes`, `/app/settings`, `/app/backup`) so navigation works with browser back/forward and refreshes without resetting the timer.
2. **Timer Accuracy & Recovery:** Timestamp-based pure state machine (`idle | running | paused | completed | interrupted`) persisted separately in IndexedDB (`kv` store). Switching to Break saves the active Focus timer snapshot so Focus state and history are never lost.
3. **Zero Extra Dependencies:** Built using native IndexedDB (with schema v1 + graceful in-memory fallback), Web Audio API (white & brown noise generated locally after user gesture), Fullscreen API (with graceful fallback), and bespoke accessible SVG charts/progress rings.
4. **Themes Scoped to Dashboard:** 4 themes (`abyssal`, `obsidian`, `slate`, `moss`) apply via `data-theme` on `<html>` only while inside `/app` so `/` retains its exact refined landing-page appearance.
5. **Local-First & Honest Limitations:** No accounts, no backend, no analytics tracking, no fake data. Browser notifications require explicit permission and honest disclosure that delivery while the browser/app is closed cannot be guaranteed without a backend/push service. Website/app blocking and native companions are intentionally excluded from this release.
6. **Skills Selected & Read:**
   - Superpowers: `using-superpowers`, `brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `verification-before-completion` (Git workflows skipped because no Git repo is initialized).
   - Awesome Agentic Skills: `frontend-design`, `tailwind-design-system`, `cinematic-ui-ux`, `react-patterns`, `typescript-pro`, `frontend-architecture`, `fixing-accessibility`, `web-design-guidelines`, `vitest-skill`, `code-review-excellence`, `unslop-ui`.
   - Hallmark: `SKILL.md` + `scripts/sloplint.mjs` for targeted visual consistency audit.
   - Hairline: not applied to the dashboard core timer workspace (no decorative SVG line illustrations needed for Milestone 1–7).
   - Inactive/excluded: `21st MCP` (placeholder key), `agy-byom` (unrelated), `Astryx` (not installed).
