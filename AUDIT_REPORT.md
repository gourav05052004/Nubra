# Complete Product, Engineering & Design Audit — Nubra SLBM Prototype

**Audit Date:** 6 December 2026  
**Repository:** `d:\Nubra\Nubra`  
**Scope:** Strictly read-only audit of the existing codebase, live rendered UI (`390×844` mobile & `1440×900` desktop), functional flows, failure/edge states (`F1`–`F7`), financial logic, PM framing, and visual design quality. No existing source files were modified during this audit.

---

## 1. Project Overview, Architecture & Technology Stack

### 1.1 What the Prototype Is
A client-side, zero-backend React SPA simulating the **SLBM (Securities Lending and Borrowing Mechanism) page & first lending order journey** for **Nubra** (an Indian broking platform), built for Journey 03 of the Nubra Product Management Intern take-home case.

### 1.2 Technology Stack
- **Build & Runtime:** React `18.3.1`, TypeScript `~5.6.2`, Vite `7.3.8` (`@vitejs/plugin-react` `4.3.4`, `base: "/"`, lazy-loaded route chunks)
- **Routing:** `react-router-dom` `6.28.0` (`BrowserRouter`, 8 concrete routes + `*` 404 fallback)
- **State Management:** `zustand` `5.0.2` (`src/state/store.ts`) paired with a pure finite state machine (`src/state/orderMachine.ts`) and `window.sessionStorage` persistence (`"nubra-slbm-session"`)
- **Styling & Animation:** Tailwind CSS `3.4.17`, CSS custom properties (`src/index.css`), `clsx` + `tailwind-merge`, `framer-motion` `11.15.0` (with `useReducedMotion()` support)
- **Typography & Icons:** Self-hosted `@fontsource/ibm-plex-sans` (`500`, `600`) & `@fontsource/ibm-plex-mono` (`400`, `500`), `lucide-react` `0.468.0`
- **Testing & Quality:** ESLint `9.17.0` (`typescript-eslint` + `react-hooks`), custom unit check (`tests/unit/noHardcodedEstimates.mjs`), Playwright `1.65.2` + `@axe-core/playwright` `4.14.1` (`tests/e2e/audit.spec.ts`, `tests/e2e/journeys.spec.ts`)
- **Hosting / Deployment Config:** `vercel.json` (SPA rewrite `/(.*) -> /index.html`), `public/_redirects` (Netlify `/* /index.html 200`), `playwright.config.ts` (`npm run preview -- --host 127.0.0.1 --port 4173`)

### 1.3 Backend, Database & External APIs
- **Backend:** None. There is no server, database, REST/GraphQL API, WebSocket, or broker/depository integration (MSW is mentioned in `docs/Nubra_SLBM_Tech_Stack.md` as optional, not installed).
- **Mock Data (`src/mocks/holdings.ts` & `SEED_ORDERS` in `src/state/store.ts`):**
  - 5 static holdings: `RELIANCE` (`100` qty, `12` pledged / `88` free, `₹2,950`), `TCS` (`50` qty, `Not eligible`, `₹4,120`), `INFY` (`120` qty, `₹1,840`), `HDFCBANK` (`80` qty, `₹1,720`), `ITC` (`500` qty, `lotSize: 100`, `₹485`).
  - 1 seeded closed order (`SLBM-9041`, `INFY`, `50` shares, `₹113` earned).
  - 3 tenure options (`1 month / 30d / SLB-JAN27`, `2 months / 60d / SLB-FEB27`, `3 months / 90d / SLB-MAR27`).
- **How It Works Internally:**
  1. Navigating to `/`, `/holdings`, `/stock/:symbol`, or `/slbm` reads static `holdings` from Zustand and computes dynamic rupee ranges via `estimateEarnings()` (`src/lib/estimate.ts`).
  2. Opening `/slbm/lend/:symbol` initializes or restores an `OrderDraft` with an `idempotencyKey`.
  3. On `/slbm/review`, checking the consent box enables `Place lending order`, which creates a `LendOrder` in Zustand (`Submitted` or `Checking` if `F7`), logs `slbm_order_placed`, and schedules browser `window.setTimeout` transitions (`~1.5s` validation → `~4s` match/partial/expire → `~0.9s` active).
  4. `track()` (`src/lib/track.ts`) emits 14 structured analytics events to `console.info` and to the `DemoControls` Event log drawer.
  5. Note on documentation drift: `docs/DESIGN.md`, `docs/QA_REPORT.md`, `docs/PLAN.md`, `README.md`, and `PROMPTS.md` still describe the earlier Warm Paper Ledger theme (`#f4f1ea`) and `/` → `/holdings` redirect, whereas the current implementation uses a **Neubrutalist Cool Ledger** theme (`#04080F`, `#507DBC`, `#A1C6EA`, `#BBD1EA`, `#DAE3E5`) and a dedicated `HomePage` at `/`.

---

## 2. Screen-by-Screen & UX Evaluation

*(Full details and screenshot mapping are in [SCREEN_INVENTORY.md](./SCREEN_INVENTORY.md) and `audit_screenshots/`.)*

1. **Home (`/`, `01-home-desktop.png`, `01-home-mobile.png`):** Strong entry point for reviewers — surfaces portfolio potential (`₹2,891 – ₹4,289` across `788` shares), a 5-step interactive journey map, the 4 trust questions, a 3-stock preview, and a `Demo controls` launcher.
2. **Holdings (`/holdings`, `02-holdings-desktop.png`):** Clean portfolio summary strip, inverse opportunity banner, working `All` / `Eligible` / `Not eligible` filter chips, working sort selector (`Est. earnings`, `Holding value`, `Idle days`, `Symbol`), sparklines, idle-days bar, and `Earn on idle shares →` chips. `TCS` expands inline to explain ineligibility (`02b-holdings-tcs-ineligible-desktop.png`).
   - **Defect observed:** Lending `88` `RELIANCE` shares to `Active` status does **not** decrement `RELIANCE`'s free shares in `/holdings`, allowing the same `88` shares to be lent repeatedly.
3. **Stock Detail (`/stock/:symbol`, `03-stock-reliance-desktop.png`, `03b-stock-tcs-ineligible-desktop.png`):** Shows 12-week price chart, total/free/pledged breakdown, disabled `Buy more` / `Sell` controls, and the inverse SLBM banner when eligible.
4. **SLBM Landing (`/slbm`, `04-slbm-landing-desktop.png`, `04-slbm-landing-mobile.png`):** Thorough narrative: hero + live cycling ticket preview + step chart, 6 institutional settlement blocks, 4-question jump strip, personalised `EarningsEstimator` (`05-earnings-estimator-desktop.png`), eligible shares list, interactive scroll/click 3-node settlement diagram (`HowItWorksAct`, `06b-how-it-works-desktop.png`), dark `InverseCalculatorBand` (`05b-inverse-calculator-desktop.png`), `SafetyCard` + `EarnVsGiveUpCard` + `04 Can I get out?` (`06-safety-and-tradeoffs-desktop.png`), 3-decision anatomy graphic, persona quotes, tenure tiers, 6 multi-open FAQs, and collapsible compliance footer.
   - **Defects observed:**
     - Clicking `Lend for 1 month` or `Lend for 2 months` in the Tenure Tiers section navigates to `/slbm/lend/RELIANCE` without a `?tenure=` param, so the ticket still opens defaulted to **3 months**.
     - Under **F6 (`No eligible shares`, `18-f6-no-eligible-empty-desktop.png`)**, the hero banner and estimator show empty states, yet `HeroTicketPreview` and `InverseCalculatorBand` still display `RELIANCE` (`88 free · ₹960 – ₹1,408`) and active `Lend` CTAs because they receive `holdings` instead of `eligibleHoldings`.
     - Notice `EarnVsGiveUpCard` statically says `"Earn ~1.2%–2.2% p.a."`, whereas individual stocks use narrower bands (`RELIANCE` `1.5%–2.2%`, `HDFCBANK` `1.3%–1.9%`).
5. **Order Ticket (`/slbm/lend/:symbol`, `07-order-ticket-desktop.png`, `07b-order-ticket-lot-rounding-custom-fee-desktop.png`):** Clean 3-decision layout (`Quantity`, `Tenure`, `Fee`), read-only fee-vs-market gauge, lock-in bar, non-sellable notice, and live Mono summary.
   - **Defects observed:**
     - Typing `0` or `-5` into Quantity and blurring **silently resets** to the previous valid quantity with no error feedback.
     - Typing an out-of-range custom fee (`0%`, `-2%`, `50%`, or empty) leaves the invalid value displayed in the input while `draft.feePct` silently retains the last valid value and `Review lending order` remains enabled.
     - On `F4` (`16-f4-shares-unavailable-desktop.png`), `Free: 0 / 100` displays correctly and disables submit, though the quantity box still displays `88`.
6. **Review & Consent (`/slbm/review`, `08-order-review-consent-desktop.png`):** Receipt-style ledger slip with dotted leaders, illustrative charges (`₹0 (illustrative)` / `At actuals`), required consent checkbox gating `Place lending order`, and double-tap idempotency protection.
7. **Order Status (`/slbm/order/:id`, `09`–`15`, `19`):** Vertical square timeline with timestamps, live `Searching for borrower` countdown, inline `Modify fee` with live rupee estimate (`10b`), `Cancel order` (`10c`), and recovery banners for `F1`, `F2`, `F3`, `F7`.
   - **Defects observed:**
     - **Recalled (`F5`) orders** opened via `View status` render **no `StatusBanner`** at all (`OrderStatusPage.tsx` has no `order.status === "Recalled"` branch).
     - **Checking (`F7`)** and **Cancelled** fall into the generic `What happens next` copy (`"Check My Lending for your full history..."`) rather than state-specific instructions (`20-demo-controls-events-desktop.png`, `10c-order-cancelled-desktop.png`).
     - In `F3` (`15-order-partial-f3-desktop.png`), clicking **Keep pending** immediately calls `MATCH` (turning all 88 shares `Matched` instantly in `orderMachine.ts`), while **Lower fee for remainder** updates `feePct` and shows a toast without scheduling a re-match attempt.
8. **My Lending (`/slbm/my-lending`, `12-my-lending-active-desktop.png`, `12b-my-lending-closed-desktop.png`, `17`, `17b`):** Clean `Active` / `Pending` / `Closed` tabs, cumulative area chart, `Request recall` modal with focus trap & `Escape` support (`17-f5-recall-modal-desktop.png`), and `T+2` recall state (`17b-f5-recalled-state-desktop.png`).
   - **Defects observed:**
     - **Accrual math mismatch:** `MyLendingPage.tsx` hardcodes `elapsedDays = 12` (`12 / 90 days`, `13%`) for Active/Matched orders, while `orderMachine.ts` sets `earnedToDate` to **1 day's fee** (`₹13` on 88 RELIANCE, instead of `12 × ₹13 ≈ ₹154`).
     - Once **Recall requested (`F5`)** is triggered, `elapsedDays` drops to `0 / 90 days` (`0%`) instead of preserving `12 / 90 days`, and no `T+2` timer transitions `Recalled` to `Closed`.

---

## 3. Functionality & Failure-State Audit Summary

*(Full per-interaction test matrix is in [FUNCTIONALITY_TEST_REPORT.md](./FUNCTIONALITY_TEST_REPORT.md).)*

- **Working well (UI simulation):** Discovery navigation (`/`, `/holdings`, `/stock/:symbol`, `/slbm`), filtering & sorting holdings, `EarningsEstimator`, `InverseCalculatorBand`, `HowItWorksAct`, 6 multi-open FAQs, `ITC` lot rounding (`150 → 200`), `RELIANCE` `Max = 88`, consent gating, idempotent double-click `Place lending order`, `F1` natural (`qty=100`) & forced rejection + `Adjust to 88 shares`, `F2` unmatched + `Lower fee to 1.4%` + `Set alert` + `Cancel`, `F4` unavailable + `Refresh`, `F5` recall modal focus trap & `Escape`, `F7` checking → auto-resolve, `Demo controls` live funnel counters + event log, and `sessionStorage` reload resilience.
- **Broken / Incomplete / Missing Edge Cases:**
  1. **Portfolio double-lending:** Matched/Active orders do not reduce free shares in `holdings`.
  2. **Tenure tier deep-linking:** `Lend for 1 month` / `2 months` links ignore chosen tenure.
  3. **Input validation gaps:** Quantity `0`/negative silently resets; invalid custom fee (`0`, negative, `>25`, blank) is accepted visually while keeping the old `feePct`.
  4. **`F6` leak:** `HeroTicketPreview` & `InverseCalculatorBand` still render `RELIANCE` when `F6` (0 eligible shares) is enabled.
  5. **`Recalled` status banner & settlement transition missing** on `OrderStatusPage`.
  6. **`F3` recovery actions:** `Keep pending` immediately force-matches 100%, and `Lower fee for remainder` does not trigger a follow-up match timer.
  7. **Missing real-world failure states:** Market hours closed (`SLBM` book closed after 3:30 PM), DP eDIS / TPIN authorization failure, corporate action foreclosure / recall notice, and borrower default / auction settlement transparency.

---

## 4. Financial Logic & SLBM Mechanics Audit

### 4.1 Exact Formula Implemented in Code (`src/lib/estimate.ts`)
```ts
low = safeQty * price * (lowFee / 100) * (safeDays / 365)
high = safeQty * price * (highFee / 100) * (safeDays / 365)
mid = (low + high) / 2
```
- **Model used:** **Annualised percentage (`% p.a.`)** pro-rated over `tenureDays / 365`, multiplied by `qty × current LTP`.
- **Daily accrual in `src/state/orderMachine.ts` (`MATCH` / `PARTIAL_MATCH`):**
  `dailyEst = Math.round((qty * price * (feePct / 100)) / 365)` (credited once as `earnedToDate` upon match).

### 4.2 Implemented Assumptions vs. Real NSE/NSCCL SLBM Mechanics (Requires Verification)
| Area | Prototype Assumption | Actual Exchange / Compliance Reality to Verify |
|---|---|---|
| **Fee Quoting Unit** | Annualised `% p.a.` (e.g. `1.8% p.a.`) | NSE SLBM order book quotes lending fee in **₹ per share** for a fixed contract series (`[VERIFY]`). |
| **Tenure & Expiry Dates** | Rolling `today + 30 / 60 / 90` days (`addDays`) paired with `SLB-JAN27/FEB27/MAR27` labels | Exchange SLBM contracts have **fixed monthly series expiry dates** (typically 1st Thursday of the month, up to 12 months), not rolling 30/60/90d from order day (`[VERIFY]`). |
| **Charges & Net Payout** | `Nubra platform fee: ₹0 (illustrative)`, `Exchange / DP charges: At actuals`; **not deducted** from `Est. earnings` | Real net payout deducts Nubra brokerage/commission, NSE transaction fee, NSCCL clearing charges, SEBI turnover fee, CDSL/NSDL pledge/block/release DP fees, and 18% GST (`[VERIFY pricing]`). |
| **Minimum Lot Size** | `RELIANCE`/`INFY`/`HDFCBANK` lot size `1`; `ITC` lot size `100` | On NSE SLBM, equity share lending lot size is **1 share** (no F&O-style 100-share lots); `ITC` lot `100` is an illustrative prototype rule (`[VERIFY]`). |
| **Early Recall & Liquidity** | Stated as `"Early recall returns shares in T+2 settlement days"` | Exchange recall settlement timelines, partial/failed recall handling, and whether accrued fee is pro-rated or forfeited on early lender recall depend on NSCCL/exchange SLBM rules (`[VERIFY]`). |
| **Corporate Actions** | `"Cash dividends & bonuses pass through per exchange rules"` | Cash dividends pass through via clearing corp; bonuses/splits adjust contract terms, while mergers/buybacks/open offers can trigger **forced early foreclosure** (`[VERIFY wording with compliance]`). |
| **Market Hours & Expiry** | `Pending` countdown shows `4:00` (`240s`) in UI and transitions in `4s` | Real SLBM trading happens during exchange market hours (`9:15 AM – 3:30 PM` IST) with EOD order expiry (`[VERIFY]`). |
| **Taxation** | Static FAQ disclaimer only | Lending fees (typically Income from Other Sources) and capital-gains continuity under CBDT Circular 2/2008 require tax advisor sign-off (`[VERIFY with tax advisor]`). |

---

## 5. Product Management Evaluation

1. **Problem-Solution Fit (Strong — 9/10):** Reframing SLBM from an order-entry problem into a **trust & comprehension gap** ("Is it safe? What do I earn? What do I give up? Can I get out?") is genuinely strong PM thinking.
2. **Target User Clarity (Strong — 8.5/10):** Consistently tailored to a buy-and-hold retail investor (FD/dividend mindset, rupee figures instead of bps, plain-language trade-offs).
3. **Onboarding & Discovery (Strong — 8/10):** Multi-surface discovery (`/`, `/holdings`, `/stock/:symbol`, `/slbm`) anchors SLBM directly to the user's own idle shares.
4. **Trust-Building Mechanisms (Strong — 8.5/10):** Equal-weight Earn vs. Give-up ledger, 3-layer protection breakdown, explicit `"Estimate, not guaranteed"` labels, and mandatory plain-language consent before placing.
5. **Financial Transparency (Moderate — 6.5/10):** Gross vs. net charges (`At actuals` without rupee impact) and `% p.a.` vs. exchange `₹/share` conversion are simplified; `My Lending` `12/90 days` vs `₹13` earned is inconsistent.
6. **UX & Friction (Strong — 8/10):** 3-decision ticket with smart defaults minimizes cognitive load; however, silent resets on invalid qty/fee and missing `?tenure=` prefill create minor friction.
7. **Happy-Path & Failure-State Handling (Very Good — 8/10):** Covers `F1`–`F7` well, especially `F1` one-tap `Adjust to 88 shares`, `F2` non-error framing + lower-fee ₹ preview, and `F7` idempotent checking. Needs fixes for `F3` recovery, `F5` status banner, and `F6` full-page consistency.
8. **Retention & Repeat Lending (Moderate — 6/10):** `My Lending` shows Active/Closed lends, and the event log tracks `slbm_order_matched`/`slbm_recall_requested`, but there is no **"Re-lend matured shares" / "Lend again"** CTA on Closed orders, no maturity/rollover notification simulation, and free holdings don't update after lending.
9. **Business Impact (Good — 7.5/10):** Ties directly to North-Star **MAL** and **G1/G2 guardrails** with live event telemetry inside `Demo controls`. Missing monetization clarity (`Nubra platform fee: ₹0`) in the live UI vs PRD's revenue hypothesis.

**What is genuinely innovative vs generic:**
- *Innovative:* Holdings-led personalized rupee estimates before any form; equal-weight "What you earn / What you give up" ledger; non-alarmist `F2` ("No borrower yet. This is normal.") with instant ₹ recalculation; live funnel & guardrail telemetry inside `Demo controls`.
- *Generic:* Persona quote cards (`A. Mehta`, `R. Nair`, `S. Kulkarni`) and static `₹0` fee tier cards feel slightly boilerplate on `/slbm`.

---

## 6. Visual & Design Quality Audit

- **Typography & Hierarchy:** `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums`) create clear separation between narrative claims and aligned rupee arithmetic. *Technical note:* `src/main.tsx` imports Sans `500/600` and Mono `400/500`, while `src/index.css` specifies `700`/`600`, causing synthetic bolding.
- **Colour & Neubrutalist Consistency:** The 5-color palette (`#04080F`, `#507DBC`, `#A1C6EA`, `#BBD1EA`, `#DAE3E5`) with `0px` corners, `2px` ink borders, and `3px–6px` hard offset shadows is applied uniformly across all routes and SVGs.
- **Accessibility & Contrast (`docs/screens/contrast-results.json`):**
  - **WCAG 2 AA:** **0 failures** across all audited routes (`mobile` & `desktop`).
  - **APCA Body Lc (`>= 75` target):** **33 pairs** currently measure below `Lc 75` — primarily `#04080F` on `#507DBC` (`4.78:1` WCAG, `Lc 35.2` APCA on primary buttons and `"Recommended"` tags) and `#1E2D45` on `#A1C6EA`/`#BBD1EA` (`Lc 65.3–72.3`). Switching primary button label to `#DAE3E5`/`#FFFFFF` on `#04080F` (or darkening button blue) would raise APCA significantly if strict Lc 75 is desired, though `#04080F` on `#507DBC` passes WCAG 2 AA (`4.78:1`).
- **Mobile Responsiveness (`390×844`):** `0px` horizontal overflow across all screens. Minor issue: the fixed `Demo controls` floating button slightly overlaps card text at scroll=0 in full-page mobile captures (already mitigated at bottom via footer padding).
- **Specific Screens Needing Polish:** `SlbmLandingPage` (`F6` leak + long vertical scroll with 3 overlapping calculators), `OrderTicketPage` (invalid qty/fee feedback + `F4` qty display), `OrderStatusPage` (`Recalled` banner + `F3` recovery), `MyLendingPage` (`12/90` vs `₹13` math + `"Lend again"` on Closed).

---

## 7. Prioritised Improvement Recommendations

- **P0 (Critical):**
  1. **Decrement free shares in `holdings`** when orders become `Pending`/`Matched`/`Active` (and restore on `Cancel`/`Expire`/`Reject`/`Close`), preventing double-lending the same `88` shares.
  2. **Add custom fee & quantity inline validation** on `OrderTicketPage` (block `Review lending order` and show explicit inline errors for `qty <= 0`, `fee <= 0`, `fee > 25`, or empty input).
  3. **Fix `F6` leak on `SlbmLandingPage`:** Hide or empty-state `HeroTicketPreview` and `InverseCalculatorBand` when `eligibleHoldings.length === 0`, and disable/redirect `Lend` tier CTAs cleanly.
- **P1 (High):**
  4. **Reconcile `MyLendingPage` accrual math & Recall progress:** Compute `earnedToDate` consistently with `elapsedDays` (e.g. `12 days × dailyEst ≈ ₹156`), preserve `elapsedDays` on `Recalled` orders, and add a `Recalled` `StatusBanner` on `OrderStatusPage`.
  5. **Pass `?tenure=1|2|3` from `SlbmLandingPage` Tenure Tiers** into `OrderTicketPage` (`startDraft`) so `"Lend for 1 month"` actually pre-selects `1 month`.
  6. **Wire `F3` `Lower fee for remainder`** to re-schedule matching on the remaining `36` shares, and show an explicit `"Simulate remaining match"` / `"Pending remainder"` distinction on `Keep pending`.
  7. **Fix `OrderStatusPage` `What happens next` copy** for `Checking` (`F7`) and `Cancelled`.
- **P2 (Medium):**
  8. **Add `"Lend again"` / rollover CTA on `Closed` orders** in `MyLendingPage` to demonstrate repeat-lending retention (Funnel step 9).
  9. **Add a concise gross-to-net charges tooltip/note** in `ReviewPage` and align `EarnVsGiveUpCard` copy (`~1.2%–2.2%`) with actual stock bands, plus note the exchange `₹/share` vs `% p.a.` conversion explicitly as `[VERIFY]`.
  10. **Import `700` Sans & `600` Mono `@fontsource` weights** in `src/main.tsx` to eliminate synthetic bolding, and sync `README.md` / `docs/DESIGN.md` with the current `/` route and Neubrutalist palette.
- **P3 (Optional):**
  11. Add an `"After-hours / Market closed"` demo state (`F8`) and an `"eDIS / TPIN authorization step"` simulation inside `ReviewPage` → `Submitted`.
  12. Trim redundant calculators on `/slbm` (e.g., merge `EarningsEstimator` and `InverseCalculatorBand` or differentiate their roles more sharply) to reduce mobile scroll length.
