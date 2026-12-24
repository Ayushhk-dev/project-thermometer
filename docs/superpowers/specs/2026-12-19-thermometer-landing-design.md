# Thermometer Official Website — Design Specification

> **Date:** 2026-12-19  
> **Scope:** Frontend-only official landing page (`/`) + temporary study-app placeholder route (`/app`) + branded 404 (`*`). No backend, authentication, database, analytics, or study dashboard implementation.  
> **Product Name:** `Thermometer` (temporary, centralized in `src/shared/constants/site.ts` for easy rename).

## 1. Intent & Why

Thermometer is a study planning and productivity application designed to help people plan study sessions, focus with customizable timers, organize tasks and schedules, reduce digital distractions, track study progress, and review productivity. The website introduces the product calmly and distinctively, showcases intended capabilities via honest interface mockups, communicates its permanent free pricing commitment, and guides visitors to launch the study application (`/app`).

## 2. Goals, Non-Goals & Anti-Goals

**Goals**
- Atmospheric, calm, focused dark-themed identity that feels like an original precision software product.
- Seamless, non-destructive use of both provided assets: `underwater-hero.jpg` (hero background) and `hourglass.png` (separate sculpted visual element).
- Clear navigation, memorable hero, interactive representative product previews (Focus, Schedule, Analytics), 7 distinctly composed feature showcases, prominent `"100% Free. Always."` commitment, 3-step How It Works, accessible expandable FAQ, Final CTA, and minimal Footer.
- Responsive across desktop (`1440px+`), tablet (`768px`), and mobile (`390px`) with zero horizontal overflow.
- Accessible keyboard support, visible focus indicators, WCAG AA+ contrast, semantic HTML, and `prefers-reduced-motion` safety.
- Strict separation between `/` landing module and `/app` placeholder entry module.

**Non-Goals**
- Study application dashboard, working timers/persistence, authentication, databases, backend APIs, cloud sync.
- Downloadable Windows or mobile installers (future plans only — no fake Download button).

**Anti-Goals**
- Generic SaaS card grids or cloned layouts/references to other products.
- Excessive neon glow, heavy glassmorphism, distracting decorative flourishes, or busy gradients.
- Invented testimonials, metrics presented as real traction, social media links, contact emails, or claiming planned features are already live.

## 3. Asset Integration Strategy (Verified Pixel-Level)

| Asset | Verified Facts | Placement & Treatment |
| --- | --- | --- |
| `public/images/underwater-hero.jpg` | `3370×1720` (~1.96:1), opaque JPEG, dark teal light rays (`#082628`, `#092D2D`) fading to `#010506`. | Full-bleed **Hero background** using `object-cover object-top`, zero heavy blur/stretch, controlled dark teal-to-void gradient scrim fading seamlessly into `--bg-void` (`#040708`) below the hero. |
| `public/images/hourglass.png` | `1216×808` (~1.50:1), opaque PNG (**0/3,876 sampled pixels transparent**). Warm wood & brass hourglass on left third (`x ≈ 18%–46%`) with warm lit bottom-left floor (`#694721`) fading to dark espresso (`#030101`–`#010001`). | **Separate editorial interlude right after the Hero/Preview section** on a warm-obsidian surface (`#060504`). Non-destructive crop framing (`object-[28%_50%]`) combined with feathered multi-edge radial CSS mask/scrim overlays so all four borders dissolve cleanly into `#060504` with zero rectangular seams. Warm brass acts as an intentional visual counterpoint to the cool teal underwater light. |

## 4. Approaches Considered

1. **Hourglass overlaid directly on Hero underwater photo** — Rejected: `hourglass.png` is 100% opaque with a warm `#694721` corner, which clashes with the cool teal rays and risks visible rectangular seams.
2. **Hourglass placed as a small icon card in Features** — Rejected: reduces a striking sculptural image to a cramped thumbnail.
3. **Hourglass as its own atmospheric editorial interlude paired with the Tagline Reveal (Selected)** — Preserves `underwater-hero.jpg` cleanly across the full hero, places `hourglass.png` inside a harmonious `#060504` obsidian chamber with seamless feathered edge dissolve, and creates a memorable cool-to-warm-to-cool cinematic rhythm.

## 5. Design System Tokens

- **Surfaces:** `--bg-void: #040708`, `--bg-surface: #070C0E`, `--bg-elevated: #0B1214`, `--bg-well: #060A0B`, `--bg-obsidian: #060504`
- **Borders:** `--border-subtle: rgba(212, 234, 236, 0.09)`, `--border-strong: rgba(212, 234, 236, 0.18)`
- **Ink:** `--ink-primary: #EEF4F4`, `--ink-secondary: #98AEB1`, `--ink-muted: #768D90` (all >= 4.5:1 on dark surfaces)
- **Accents:** `--accent-teal: #5EB5BA`, `--accent-teal-hover: #7CC8CC`, `--accent-teal-soft: rgba(94, 181, 186, 0.10)`, `--accent-brass: #C8A46B` (subtle echo inside the hourglass interlude only)
- **Typography:** Self-hosted `Manrope` (primary display + body, bundled locally via `@fontsource-variable/manrope` to avoid third-party font requests/tracking) and `Geist Mono` (`@fontsource-variable/geist-mono` for timer readouts, durations, and indices). Sentence case; `text-wrap: balance` on headings, `pretty` on body. No italics, no ultra-bold (900).
- **Motion:** Weighted curve `cubic-bezier(0.22, 1, 0.36, 1)`. Compositor-only (`transform`, `opacity`). `IntersectionObserver` single-fire reveals and word-by-word tagline reveal (full text visible immediately under `prefers-reduced-motion: reduce` and without JS).
- **Icons:** `lucide-react` exclusively.

## 6. Page & Route Architecture

### Routes
- `/` — Official Thermometer landing page (`LandingPage`).
- `/app` — Temporary, clearly labeled placeholder page (`StudyAppEntryPage`) explaining the study workspace is not built in this frontend-only phase, with a link back to `/`.
- `*` — Branded 404 (`NotFoundPage`) with a link back to `/`.
- `/privacy` — Simple frontend-only Privacy notice page (zero tracking, zero cookies, zero accounts in this phase) so footer privacy links resolve to a real route rather than a dead `#`.

### Landing Page Section Order
1. **Skip Link + Sticky Compact Navigation** — Thermometer logo + wordmark, `Features`, `How It Works`, `FAQ`, `Launch Study` (`/app`). Responsive full-height animated mobile drawer with focus management & `Escape` close.
2. **Hero Section (`#top`)** — `underwater-hero.jpg` background, controlled dark gradient overlay, eyebrow, memorable headline (`"Plan the work. Hold the focus. Make time count."`), supporting sentence, primary CTA `Launch Study` (`/app`), secondary CTA `Explore Features` (smooth scroll to `#features`), and an integrated **interactive tabbed Product Preview** (`Focus` / `Schedule` / `Analytics`) clearly labeled as representative interface previews.
3. **Hourglass Interlude & Tagline Reveal (`#philosophy`)** — Seamless transition into `#060504` obsidian featuring feathered `hourglass.png` alongside a multi-line word-by-word scroll-revealed focus statement.
4. **Feature Showcase (`#features`)** — Asymmetric varied layouts for all 7 capabilities, each with an editable availability status (`planned` | `in-design` | `available`):
   - **Focus Timer** (wide split + interactive sample timer preview)
   - **Smart Scheduling** (reversed split + sample weekly calendar strip)
   - **Distraction Blocker** + **Focus Sounds** (asymmetric duo: blocker toggle list + ambient noise mixer visual)
   - **Analytics** (full-width horizontal band + calm SVG study-hours chart mockup with sample data)
   - **Session History** + **Customization** (asymmetric pair: session log table + preference controls preview)
5. **Free Forever (`#free`)** — Architectural manifesto band anchored by `"100% Free. Always."` and five permanent commitments (No advertisements, No subscriptions, No premium tiers, No locked features, No paid upgrades).
6. **How It Works (`#how-it-works`)** — Calibrated 3-step progression (`1. Open Thermometer`, `2. Plan your study session`, `3. Focus, track and improve`) with crisp minimal UI vignettes.
7. **FAQ (`#faq`)** — Accessible expandable accordion (`aria-expanded`, `aria-controls`, keyboard reachable) covering: Is Thermometer free?, Do I need an account?, Can I use it on my phone?, Can I block distracting websites?, Will a downloadable version be available? — honestly separating permanent commitments from planned/undecided details.
8. **Final CTA & Footer** — Calm deep-teal closing horizon with `Launch Study` (`/app`), plus footer with Thermometer branding, navigation links, feature links, Privacy link (`/privacy`), and copyright notice (`© 2026 Thermometer`).

## 7. Left to Builder (Sensible Defaults)

- Exact Tailwind v4 `@theme` bindings and Vite/Vitest config versions (latest compatible stable versions via `npm`).
- Sample realistic data labels (e.g., study subjects like `"Organic Chemistry"`, `"Linear Algebra"`, `"Systems Notes"`, odd-decimal sample stat hours like `24.6h` clearly flagged as preview sample data).
- Interactive micro-controls inside preview mockups (tab switching, FAQ toggle, timer mode switch / blocker preview toggle / noise channel selection) stay purely client-side local state and never claim to persist or enforce OS-level blocking.

## 8. Verification Criteria

- TypeScript check (`npx tsc --noEmit`) exits 0.
- Full Vitest + React Testing Library suite passes with 0 failures (covering routes, navbar/mobile menu, CTA navigation, preview tabs, feature availability rendering, FAQ accordion, privacy/404 pages, reduced-motion handling, no dead links).
- Production build (`npm run build`) exits 0 cleanly.
- Browser inspection at desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) verifies image framing, zero hourglass box seams, zero horizontal overflow, console cleanliness, keyboard navigation, and accessible contrast.
