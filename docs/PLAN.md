# Implementation Plan: Nubra SLBM Prototype

## 1. Overview
A clickable, mobile-first (390px) and desktop-ready (1440px) web prototype for Nubra's **SLBM Page & First Lending Order Journey**. Built with React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui primitives (overridden to `0px` border radius), React Router, Zustand, Framer Motion (light use, respecting `prefers-reduced-motion`), and `lucide-react`.

## 2. Routes & Screens
| Route | Screen | Key Behaviour |
|---|---|---|
| `/` | Redirect | Redirects to `/holdings` |
| `/holdings` | Holdings | 5 holdings as `--surface` inset cards. Eligible stocks show square `Earn on idle shares` chip; `TCS` shows muted `Not eligible` with tap-to-reveal reason. |
| `/stock/:symbol` | Stock Detail | Displays stock summary; if eligible & held, shows banner `"You hold X shares. Lend them and earn about ₹Y"` linking to `/slbm?stock=:symbol`. |
| `/slbm` | SLBM Landing | Exact 10-band layout from `DESIGN.md` §5: Header, Hero (`112px`/`84px` display, personalised estimator, browser-framed ticket preview), Logo cloud (6 placeholders), 3 Feature rows (Estimator, Safety + Earn/Give-up cards, 3-decision preview + Eligible stocks list), 3-step Process, Testimonials (fictional placeholders), Pricing/Tenure tiers, 6 multi-open FAQs, Closing banner, Footer with risk disclosure. Supports F6 empty state when no shares are eligible. |
| `/slbm/lend/:symbol` | Order Ticket | Bottom sheet on mobile / centred panel on desktop over dimmed `--ground`. 3 decisions: Quantity (lot stepper + `Max eligible`), Tenure (`1 / 2 / 3 months`, `3 months` tagged `Recommended` in `#0068ad`), Fee (`Market-based (recommended)` default + `Set my own` toggle). Live Mono summary card. |
| `/slbm/review` | Review & Consent | Plain-language summary, illustrative charges (`[VERIFY pricing]`), required consent checkbox gating `Place lending order` button. Generates idempotency key to prevent duplicate orders on double-tap. |
| `/slbm/order/:id` | Order Status | Vertical square-node timeline (`Submitted → Pending → Matched → Active`), `What happens next` inset card, `Modify fee` / `Cancel` on pending. Handles F1 (Rejected + 1-tap `Adjust to 88 shares`), F2 (Expired/unmatched + `Lower fee`), F3 (Partial match + 2-segment bar), F7 (Timeout checking + auto-resolve). |
| `/slbm/my-lending` | My Lending | Square segmented tabs (`Active` / `Pending` / `Closed`), earned-to-date, return date, `Request recall` with impact modal (F5). |

## 3. Order State Machine (`src/state/orderMachine.ts`)
- **States:** `Draft → Submitted → Pending → Matched | PartiallyMatched | Rejected | Expired → Active → Closed`, plus `Cancelled`, `Recalled`, and transient `Checking` (F7).
- **Timers:** `Submitted` transitions to `Pending` (or `Rejected` if F1 / `qty > freeQty`) after ~1.5s; `Pending` transitions to `Matched` (or `Expired` / `PartiallyMatched` per demo scenario) after ~4s.
- **Idempotency:** Each review session generates an `idempotencyKey`; repeated clicks on `Place lending order` with the same key return the existing order without creating a duplicate.

## 4. Components & Modules
- `src/lib/estimate.ts`: Pure function `estimateEarnings(qty, price, feeBand, tenureDays)` returning `{ low, high, timestamp }`.
- `src/lib/track.ts`: Logs all 14 PRD §4.4 events to console and to the Zustand event log.
- `src/lib/format.ts`: Indian rupee formatting (`₹1,234`), tabular numbers, date helpers.
- `src/mocks/holdings.ts`: 5 holdings (`RELIANCE` 100 with 12 pledged, `TCS` 50 not eligible, `INFY` 120, `HDFCBANK` 80, `ITC` 500 with lot size 100).
- `src/components/`: `AppHeader`, `AppFooter`, `SafetyCard`, `EarnVsGiveUpCard`, `EarningsEstimator`, `StatusTimeline`, `StatusBanner`, `RecallModal`, `DemoControls`.

## 5. Build Order
1. Scaffold Vite + React 18 + TypeScript + Tailwind + shadcn/ui dependencies.
2. Configure `DESIGN.md` §9 CSS variables, Google Fonts (`IBM Plex Sans` 500/600, `IBM Plex Mono` 400/500), and global `0px` border radius.
3. Implement `src/lib/*`, `src/mocks/holdings.ts`, `src/state/orderMachine.ts`, and `src/state/store.ts`.
4. Build shared components (`AppHeader`, `StatusBanner`, `StatusTimeline`, `SafetyCard`, `EarnVsGiveUpCard`, `EarningsEstimator`, `DemoControls`).
5. Build all 6 route pages + F1–F7 failure states.
6. Verify in browser at `390px` and `1440px`, fix any layout/a11y/console issues, run `npm run build` and `npm run lint`.
7. Write `README.md` and `PROMPTS.md`.
