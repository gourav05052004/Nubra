# Nubra SLBM Prototype — "Earn a fee on shares you already hold"

A clickable, mobile-first (`390px`) and desktop-ready (`1440px`) prototype for the **SLBM (Securities Lending and Borrowing Mechanism) page & first lending order journey** at Nubra.

Built from `/docs/Nubra_SLBM_PRD.md`, `/docs/Nubra_SLBM_Tech_Stack.md` (Section A), and `/docs/DESIGN.md`. Mock data only; no backend.

---

## Live Demo & Repository

- **Live Prototype:** https://nubra-five.vercel.app/ (public access, no login required)
- **GitHub Repository:** https://github.com/gourav05052004/Nubra
- **Reviewer Guide:** [REVIEWER_GUIDE.md](REVIEWER_GUIDE.md)
- **Final QA & Domain Report:** [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md)

### GitHub Repo "About" Suggestion

- **Description:** `Clickable mobile-first & desktop prototype for Nubra's SLBM/SLBS (Securities Lending & Borrowing) page and first lending order journey — Neubrutalist Cool Ledger UI, React + TypeScript + Vite + Zustand.`
- **Topics:** `slbm`, `slbs`, `fintech`, `react`, `typescript`, `tailwindcss`, `zustand`, `playwright`, `prototype`

## Reviewer guide

1. **Open `/holdings`** to inspect eligible vs. ineligible shares, idle days, and portfolio lendable value.
2. **Follow the happy path** on `RELIANCE`: tap `Earn on idle shares` → review the SLBM landing page & estimator → configure quantity, tenure, and fee on `/slbm/lend/RELIANCE` → consent and place the order on `/slbm/review` → watch `Submitted → Pending → Matched → Active` on `/slbm/order/:id` → manage it in `/slbm/my-lending` and test **F5 Early Recall** (`Request recall` → `Simulate recall settlement` → `Closed` → `Lend again`).
3. **Use `Demo controls`** (bottom-right) to test failure and edge states (`F1` rejected / pledged shares, `F2` unmatched / expired, `F3` partial match, `F4`–`F7`) and inspect the live analytics Event log.

## Tech

- **Frontend:** React 18, TypeScript, Vite (lazy-loaded routes, `base: "/"`), Tailwind CSS (`#DAE3E5` / `#A1C6EA` / `#BBD1EA` / `#507DBC` / `#04080F` Neubrutalist Cool Ledger tokens), Framer Motion, Lucide React
- **State & Persistence:** Zustand + pure order state machine (`src/state/orderMachine.ts`), idempotent share-accounting reconciliation (`total`, `pledged`, `reserved`, `lent`, `available`), `sessionStorage` rehydration with graceful `/slbm` fallback
- **Typography:** Self-hosted IBM Plex Sans & IBM Plex Mono via `@fontsource` (`font-display: swap`)
- **Quality & Hosting:** ESLint, unit tests, Playwright E2E + axe-core + WCAG 2 / APCA contrast audit, Vercel (`vercel.json`) & Netlify (`public/_redirects`) SPA routing

---

## How to Run

```bash
npm install
npm run dev
```

Other checks & tests:
```bash
npm run test:unit # Verify zero hardcoded rupee estimates or inline [VERIFY] in UI
npm run build     # TypeScript check + Vite production build
npm run lint      # ESLint
npm run test:e2e  # Playwright E2E, axe-core, WCAG/APCA contrast & screenshot suite
```

---

## Route Map

| Route | Screen | Description |
|---|---|---|
| `/` | Home | Neubrutalist entry hub with live portfolio gross fee estimate, 5-step guided journey map, 4 core trust questions, and 3-stock preview. |
| `/holdings` | Holdings | Summary strip (portfolio value, lendable value, gross potential, avg idle days), inverse-ground idle-shares banner, filter chips (`All` / `Eligible` / `Not eligible`), sort, mini sparklines, idle-days bars, consistent simulated `available / pledged / reserved / lent` accounting, and square `Earn on idle shares` / `Not eligible` controls. |
| `/stock/:symbol` | Stock Detail | e.g. `/stock/reliance`. Shows 12-week neutral SVG price chart, holding breakdown (`total`, `available`, `pledged`, `reserved/lent`), and an inverse-ground SLBM prompt when eligible. Friendly not-found state for unknown symbols. |
| `/slbm` | SLBM Landing | Trust-first landing page: live cycling ticket preview + step chart, 6 settlement infrastructure cards, 4-question jump strip, personalised per-share gross estimator, eligible shares list, 3-node settlement diagram (`You → Clearing corp → Borrower`), Safety + Earn vs Give-up + Early recall cards, 3 fixed monthly series cards (`SLBS-JAN27/FEB27/MAR27`), 6 multi-open FAQs, and closing banner. Consistent `F6` empty state across all sections. |
| `/slbm/lend/:symbol` | Order Ticket | Bottom sheet on mobile / centred panel on desktop. 3 decisions: Quantity (stepper + strict inline validation), fixed monthly Series (`Jan/Feb/Mar 2027` with reverse-leg dates), Fee in `₹/share` (`Market` + `Set my own` with strict inline validation). Includes fee-vs-market band gauge, reverse-leg bar, non-sellable notice, and gross vs. charges Mono summary. |
| `/slbm/review` | Review & Consent | Receipt-style ledger slip with dotted leaders, gross fee vs. `Subject to confirmation` / `At actuals + GST` charges, required consent checkbox gating `Place lending order`, and idempotency key. |
| `/slbm/order/:id` | Order Status | Vertical square-node timeline (`Submitted → Matching → Matched & Settling → Active Lending` + `Recalled` / `Closed`), skeleton loader, live `Searching for borrower` indicator, inline `Modify fee` (`₹/share`), `Cancel`, and `F1`–`F3`, `F5`, `F7` recovery actions. |
| `/slbm/my-lending` | My Lending | Square segmented tabs (`Active` / `Pending` / `Closed`), series progress bars, gross earned-to-date, cumulative area charts, `Request recall` (`F5`) with reason selector & simulated settlement, and `Lend again` CTA on `Closed` orders. |

---

## How to Use Demo Controls (F1–F7 & Event Log)

Click **`Demo controls`** in the bottom-right corner on any screen (opens as a `320px` docked right-hand drawer on `>=1024px` that resizes page content, or a bottom sheet on `<1024px`):

1. **Scenarios tab** (sets the outcome for the next order you place):
   - **Happy path:** `Submitted` → `Pending` (~1.5s) → `Matched` (~4s) → `Active`.
   - **Force rejected (F1):** Simulates requesting `100` `RELIANCE` shares when `12` are pledged (`88` available). Shows error banner `"12 of your 100 shares are pledged"` with a one-tap **`Adjust to 88 shares`** button that reopens `/slbm/lend/RELIANCE?qty=88`.
   - **Force unmatched (F2):** Order expires unmatched with neutral warn banner `"No borrower yet. This is normal."` plus **`Lower fee`** (with updated ₹ estimate), **`Set alert`**, and **`Cancel`** actions.
   - **Force partial match (F3):** Shows `"60 of 100 matched, 40 pending"` (60% matched) with a square two-segment quantity strip and **`Keep pending`**, **`Cancel remainder`**, and **`Lower fee for remainder`** actions.
   - **Force timeout (F7):** Shows `"We're checking if your order went through"` with no duplicate submit and auto-resolves to the real status.
   - **F6 (No eligible shares):** Checkbox toggles the empty state on `/slbm`.
   - **F4 (Shares unavailable):** Checkbox simulates `0` free `RELIANCE` shares in `/slbm/lend/RELIANCE`, disabling the CTA and offering `Refresh free quantity`.
   - **Reset all data:** Restores initial holdings, seed orders, and clears the event log.
2. **Event log tab:** Live stream of PRD §4.4 analytics events (`slbm_entry_viewed`, `slbm_entry_clicked`, `slbm_landing_viewed`, `slbm_safety_expanded`, `slbm_estimator_used`, `slbm_lend_tapped`, `slbm_ticket_opened`, `slbm_ticket_field_changed`, `slbm_consent_checked`, `slbm_order_placed`, `slbm_order_rejected`, `slbm_order_matched`, `slbm_order_expired`, `slbm_recall_requested`).

---

## Illustrative `[VERIFY]` Items

Every item below is an unconfirmed assumption from the PRD/Design/Tech Stack and is marked with an **Illustrative** badge/tooltip in the UI:

1. **SLBS lot size & contract series (`[VERIFY]`):** All eligible stocks use NSE SLBS permitted lot size `1` (illustrative); monthly series (`SLBS-JAN27`, `SLBS-FEB27`, `SLBS-MAR27`) map to fixed first-Tuesday reverse-leg expiry dates (`05 Jan`, `02 Feb`, `02 Mar 2027`, subject to the applicable settlement calendar). Other NSE SLBS variants (`R3` 3-day series and full 12-month series `01`–`12`) are outside the simulated v1 scope.
2. **Per-share fee bands & quoting (`[VERIFY]`):** Lending fees are shown in `₹ per share` for the selected series rather than annualised `% p.a.`; `estimateEarnings()` labels all figures as gross estimates before charges and `"Estimate, not guaranteed"`.
3. **Platform pricing & charges (`[VERIFY pricing]`):** Nubra brokerage/platform fee is marked `"Subject to confirmation"` and exchange/NSCCL/DP/GST charges as `"At actuals + GST"`.
4. **Safety & settlement copy (`[VERIFY wording with compliance]`):** Clearing-corporation guarantee, borrower collateral, and 6 settlement infrastructure cards are marked illustrative.
5. **Corporate actions & voting rights (`[VERIFY]`):** Dividend pass-through and AGM/EGM voting-right pause wording is flagged for compliance verification.
6. **Recall rules & timelines (`[VERIFY]`):** Early recall return timing and accrued/forfeited fee treatment are governed by exchange & clearing rules (no guaranteed `T+2` promise).
7. **Tax treatment (`[VERIFY with tax advisor]`):** Static FAQ note only; no tax calculation or reporting in v1.
8. **Eligibility reasons (`[VERIFY]`):** `TCS` ineligibility reason (`"Not in the exchange SLBM eligible list for the current series."`) is illustrative.
9. **SLBS trading hours & corporate actions (verified against NSE / NCL docs, operational confirmation required):** NSE SLBS trades 9:00 AM–5:00 PM IST; standard monthly series (`01`–`12`) settle reverse-leg on the first Tuesday of the expiry month (subject to settlement calendar); cash dividends pass through via NCL while bonus/merger corporate actions trigger mandatory foreclosure with pro-rata fee refund. All mock figures remain illustrative.
