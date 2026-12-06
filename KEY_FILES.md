# Key Source Files Inventory — Nubra SLBM Prototype

This document maps every important file in `d:\Nubra\Nubra` and what it controls.

## 1. Entry, Routing & Styling
- `index.html` — HTML shell, meta tags (OpenGraph/Twitter), `<meta name="theme-color" content="#DAE3E5" />`, favicon link.
- `src/main.tsx` — Mounts React app and imports self-hosted `@fontsource/ibm-plex-sans` (`500`, `600`) and `@fontsource/ibm-plex-mono` (`400`, `500`).
- `src/App.tsx` — `BrowserRouter`, lazy-loaded route definitions (`/`, `/holdings`, `/stock/:symbol`, `/slbm`, `/slbm/lend/:symbol`, `/slbm/review`, `/slbm/order/:id`, `/slbm/my-lending`, `*`), `AnimatePresence` page transitions, global `ToastContainer` and `DemoControls` layout offset (`lg:pr-[320px]`).
- `src/index.css` — CSS custom properties for the 5-color Neubrutalist palette (`#04080F`, `#507DBC`, `#A1C6EA`, `#BBD1EA`, `#DAE3E5`), semantic status tints, global `border-radius: 0 !important`, typography scale (`.text-display`, `.text-h1`, `.text-h2`, `.text-figure`, `.text-small`), `.brutal-card*` classes, button primitives, `.ledger-grid-bg`, `.row-lift`, and reduced-motion rules.
- `tailwind.config.ts` — Maps Tailwind color utilities (`ground`, `ground-alt`, `ground-inverse`, `surface`, `accent`, `text*`, `status-*`) and font stacks to CSS variables.

## 2. Core Domain Logic, State & Mock Data
- `src/lib/estimate.ts` — Pure earnings formula `estimateEarnings(qty, price, feeBandPct, tenureDays, now)` computing `(qty * price * (fee% / 100) * (days / 365))` and returning `{ low, high, mid, formattedRange, timestamp }`.
- `src/lib/format.ts` — Indian locale rupee formatter (`formatINR`, `formatINRRange`), percentage formatter (`formatPct`), date/time helpers (`addDays`, `formatShortDate`, `formatTime`).
- `src/lib/track.ts` — Analytics event emitter (`track(name, props)` + `subscribeEvents`) supporting all 14 PRD §4.4 funnel/guardrail events.
- `src/lib/utils.ts` — `cn()` helper combining `clsx` and `tailwind-merge`.
- `src/mocks/holdings.ts` — Static portfolio (`RELIANCE`, `TCS`, `INFY`, `HDFCBANK`, `ITC`) with lot sizes, pledged counts, illustrative fee bands, demand labels, idle days, 12-point price series, and `TENURE_OPTIONS`.
- `src/state/orderMachine.ts` — Pure order state machine (`OrderStatus` union, `createOrderFromDraft`, `transitionOrder`) handling `Submitted`, `Checking`, `Pending`, `Matched`, `PartiallyMatched`, `Rejected`, `Expired`, `Active`, `Cancelled`, `Recalled`, `Closed`.
- `src/state/store.ts` — Zustand store (`useSlbmStore`) managing `holdings`, `orders` (with `SEED_ORDERS`), `draft`, `demoScenario`, `demoNoEligible`, `demoUnavailableSymbol`, `events`, `toasts`, `activeTimers`, `sessionStorage` sync (`nubra-slbm-session`), and `scheduleLifecycle` timer orchestration.

## 3. Pages (`src/pages/`)
- `src/pages/HomePage.tsx` — Root landing page (`/`) with live portfolio potential, 5-step journey map, 4 core questions band, 3-stock preview, capabilities, and closing CTA.
- `src/pages/HoldingsPage.tsx` — Demat portfolio (`/holdings`) with summary strip, inverse SLBM banner, filter chips, sort selector, stock rows, and inline `Not eligible` disclosure.
- `src/pages/StockPage.tsx` — Stock detail (`/stock/:symbol`) with 12-week price chart, holding breakdown, disabled spot trading buttons, and SLBM upsell banner (if eligible).
- `src/pages/SlbmLandingPage.tsx` — Main SLBM education & conversion page (`/slbm`) with hero, live ticket preview, settlement chain, 4-question jump strip, `EarningsEstimator`, eligible stock list, `HowItWorksAct`, `InverseCalculatorBand`, `SafetyCard`, `EarnVsGiveUpCard`, Recall card, 3-decision anatomy SVG, personas, tenure tiers, FAQs, and `F6` empty state.
- `src/pages/OrderTicketPage.tsx` — 3-decision order form (`/slbm/lend/:symbol`) with lot stepper/input, tenure selector, market/custom fee toggle, fee-vs-market gauge, lock-in bar, Mono summary, and `F4` unavailable state.
- `src/pages/ReviewPage.tsx` — Receipt-style summary (`/slbm/review`), illustrative charges, consent checkbox gating `Place lending order`, and idempotency support.
- `src/pages/OrderStatusPage.tsx` — Order tracking & recovery (`/slbm/order/:id`) with `StatusBanner`, `StatusTimeline`, `240s` countdown, inline fee modifier with live ₹ preview, `F1`/`F2`/`F3`/`F7` recovery controls, and `/slbm` redirect if order ID is missing.
- `src/pages/MyLendingPage.tsx` — Post-order portfolio (`/slbm/my-lending`) with `Active`/`Pending`/`Closed` tabs, accrued earnings counter, cumulative area chart, and `RecallModal` (`F5`) trigger.
- `src/pages/NotFoundPage.tsx` — Fallback `404` page (`*`).

## 4. Reusable Components (`src/components/`)
- `src/components/AppHeader.tsx` — Sticky header (`Home`, `Holdings`, `SLBM`, `My Lending`, `Help`, `Start lending` CTA) and mobile drawer menu.
- `src/components/AppFooter.tsx` — 4-column footer with collapsible `SLBM Risk Disclosure & Illustrative Data Notice`.
- `src/components/Wordmark.tsx` — Square `NUBRA` brand mark and wordmark.
- `src/components/AnimatedINR.tsx` — Ease-out count-up animation for rupee figures (`useReducedMotion`-aware).
- `src/components/Charts.tsx` — Custom neutral/palette SVG visualizations (`HeroAccrualStepChart`, `MonthlyAccrualBarChart`, `MiniSparkline`, `StockPriceChart`, `CumulativeEarningsAreaChart`, `EmptyStateSquareArt`).
- `src/components/HeroTicketPreview.tsx` — Cycling 3-tab browser-framed preview of the SLBM order ticket on `/slbm`.
- `src/components/EarningsEstimator.tsx` — Interactive stock & tenure earnings estimator card on `/slbm`.
- `src/components/HowItWorksAct.tsx` — Scroll/click-driven 3-node (`You → Clearing corp → Borrower`) SVG settlement diagram.
- `src/components/InverseCalculatorBand.tsx` — Dark `#04080F` interactive slider & bar-chart comparison (`₹0` idle vs lending).
- `src/components/SafetyCard.tsx` — 3-layer security model (`Exchange clearing`, `Borrower collateral`, `Your ownership`) + expandable compliance details.
- `src/components/EarnVsGiveUpCard.tsx` — Equal-weight side-by-side credit/debit trade-off ledger.
- `src/components/StatusBanner.tsx` — Accessible `role="status"` banner for `error`, `warn`, `ok`, and `info` order states.
- `src/components/StatusTimeline.tsx` — Vertical square-node order progress timeline with status-aware subtitles and timestamps.
- `src/components/RecallModal.tsx` — Accessible, focus-trapped confirmation dialog for `F5` early recall (`T+2`).
- `src/components/DemoControls.tsx` — Reviewer toolbar (`Happy path`, `F1`–`F7` toggles, `Reset all data`) and live Funnel/Guardrail + Event log drawer.
- `src/components/IllustrativeTag.tsx` — Clickable info icon/badge with Esc/click-outside compliance tooltip.
- `src/components/ToastContainer.tsx` — Bottom-right notification stack for state transitions.

## 5. Tests, Documentation & Deployment
- `tests/unit/noHardcodedEstimates.mjs` — Ensures zero hardcoded numeric `₹` estimates or raw `[VERIFY]`/`wordmark placeholder` strings in `src/`.
- `tests/e2e/audit.spec.ts` & `tests/e2e/helpers.ts` — Automated checks across routes at `390×844` and `1440×900` for overflow, `0px` border-radius, font loading, `axe-core`, WCAG 2 / APCA contrast, reduced motion, and screenshot generation.
- `tests/e2e/journeys.spec.ts` — End-to-end tests for happy path, `F1`–`F7`, lot rounding, idempotency, deep links, and reload persistence.
- `vercel.json` & `public/_redirects` — SPA routing rewrites for Vercel and Netlify.
- `docs/` (`Nubra_SLBM_PRD.md`, `Nubra_SLBM_Tech_Stack.md`, `DESIGN.md`, `PLAN.md`, `DECISIONS.md`, `QA_REPORT.md`, `screens/`), `README.md`, `PROMPTS.md` — Product specification, design system, prompts, and pre-audit screenshots.
