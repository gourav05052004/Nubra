# Nubra SLBM Prototype — "Earn a fee on shares you already hold"

A clickable, mobile-first (`390px`) and desktop-ready (`1440px`) prototype for the **SLBM (Securities Lending and Borrowing Mechanism) page & first lending order journey** at Nubra.

Built from `/docs/Nubra_SLBM_PRD.md`, `/docs/Nubra_SLBM_Tech_Stack.md` (Section A), and `/docs/DESIGN.md`. Mock data only; no backend.

---

## Live demo

https://nubra-omega.vercel.app/

### GitHub Repo "About" Suggestion

- **Description:** `Clickable mobile-first & desktop prototype for Nubra's SLBM (Securities Lending and Borrowing Mechanism) page and first lending order journey — Warm Paper Ledger UI, React + TypeScript + Vite + Zustand.`
- **Website:** `https://nubra-omega.vercel.app/`
- **Topics:** `slbm`, `fintech`, `react`, `typescript`, `tailwindcss`, `zustand`, `playwright`, `prototype`

## Reviewer guide

1. **Open `/holdings`** to inspect eligible vs. ineligible shares, idle days, and portfolio lendable value.
2. **Follow the happy path** on `RELIANCE`: tap `Earn on idle shares` → review the SLBM landing page & estimator → configure quantity, tenure, and fee on `/slbm/lend/RELIANCE` → consent and place the order on `/slbm/review` → watch `Submitted → Pending → Matched → Active` on `/slbm/order/:id` and manage it in `/slbm/my-lending`.
3. **Use `Demo controls`** (bottom-right) to test failure and edge states (`F1` rejected / pledged shares, `F2` unmatched / expired, `F3` partial match, `F4`–`F7`) and inspect the live analytics Event log.

## Tech

- **Frontend:** React 18, TypeScript, Vite (lazy-loaded routes, `base: "/"`), Tailwind CSS (`#f4f1ea` Warm Paper Ledger tokens), Framer Motion, Lucide React
- **State & Persistence:** Zustand + pure order state machine (`src/state/orderMachine.ts`), `sessionStorage` rehydration with graceful `/slbm` fallback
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
| `/` | Redirect | Redirects to `/holdings` |
| `/holdings` | Holdings | Summary strip (portfolio value, lendable value, 3m potential, avg idle days), inverse-ground idle-shares banner, filter chips (`All` / `Eligible` / `Not eligible`), sort, mini sparklines, idle-days bars, and square `Earn on idle shares` / `Not eligible` controls. |
| `/stock/:symbol` | Stock Detail | e.g. `/stock/reliance`. Shows 12-week neutral SVG price chart, holding breakdown, and an inverse-ground SLBM prompt (`"You hold 100 shares. Lend them and earn about ₹X"`) when eligible. Friendly not-found state for unknown symbols. |
| `/slbm` | SLBM Landing | Warm paper ledger landing page with subtle 4% ledger-grid on hero & process bands: live cycling browser-framed ticket + accrual step chart, 6 settlement placeholders, personalised estimator, interactive scroll-driven 3-node settlement diagram (`You → Clearing corp → Borrower`), inverse-ground idle-vs-lending calculator with monthly bar chart, equal-weight Earn vs Give-up ledger + 3-layer safety strip, fictional sample quotes, 3 tenure tiers, 6 multi-open FAQs, and closing banner. Supports F6 empty state. |
| `/slbm/lend/:symbol` | Order Ticket | Bottom sheet on mobile / centred panel on desktop. 3 decisions: Quantity (lot stepper + editable input with lot rounding + `Max eligible`), equal-cell Tenure (`1/2/3 months`, `3 months` tagged `Recommended`), equal-cell Fee (`Market-based (recommended)` + `Set my own`). Includes read-only fee-vs-market-band gauge, lock-in timeline bar, non-sellable notice, and live Mono summary card. |
| `/slbm/review` | Review & Consent | Receipt-style ledger slip with dotted leaders, illustrative charges, clearly framed required consent checkbox gating `Place lending order`, and idempotency key to prevent duplicate orders on double-tap. |
| `/slbm/order/:id` | Order Status | Vertical square-node timeline with timestamps (`Submitted → Pending → Matched → Active`), skeleton loader for 1.5s sync states, live `Searching for borrower` square-pulse indicator + countdown, `MATCHED` stamp, order snapshot card, `What happens next`, `Modify fee` / `Cancel` on pending, and failure/edge recovery actions (`F1`–`F3`, `F7`). Friendly not-found state for unknown IDs. |
| `/slbm/my-lending` | My Lending | Square segmented tabs (`Active` / `Pending` / `Closed`), accrual progress bars, earned-to-date count-up, cumulative earnings area charts, designed square-block SVG empty states, and `Request recall` with an accessible focus-trapped modal (`F5`). |

---

## How to Use Demo Controls (F1–F7 & Event Log)

Click **`Demo controls`** in the bottom-right corner on any screen (opens as a `320px` docked right-hand drawer on `>=1024px` that resizes page content, or a bottom sheet on `<1024px`):

1. **Scenarios tab** (sets the outcome for the next order you place):
   - **Happy path:** `Submitted` → `Pending` (~1.5s) → `Matched` (~4s) → `Active`.
   - **Force rejected (F1):** Shows error banner `"12 of your 100 shares are pledged"` with a one-tap **`Adjust to 88 shares`** button that reopens `/slbm/lend/RELIANCE?qty=88`. *(Also triggers naturally if you manually step `RELIANCE` to `100` shares, since `12` are seeded as pledged.)*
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

1. **SLBM lot sizes & tenure/series structure (`[VERIFY]`):** `ITC` uses an illustrative lot size of `100`; `1/2/3 month` tenures map to placeholder series labels (`SLB-JAN27`, `SLB-FEB27`, `SLB-MAR27`).
2. **Fee bands & quoting (`[VERIFY]`):** Annualised fee bands (`1.2%–2.2% p.a.`) and stock prices are illustrative mock data; `estimateEarnings()` labels all ₹ figures `"Estimate, not guaranteed"`.
3. **Platform pricing & charges (`[VERIFY pricing]`):** Nubra platform fee is shown as `₹0 (placeholder)` and exchange/DP charges as `"At actuals"`. The landing page Pricing section is repurposed as the 3 tenure tiers per `DESIGN.md` §5.
4. **Safety & settlement copy (`[VERIFY wording with compliance]`):** Clearing-corporation guarantee, borrower collateral, and 6 settlement participant logos are marked as placeholders/illustrative.
5. **Corporate actions & voting rights (`[VERIFY]`):** Dividend pass-through and AGM/EGM voting-right pause wording is flagged for compliance verification.
6. **Recall rules & timelines (`[VERIFY]`):** Early recall return timeline is shown as `"T+2 settlement days"`.
7. **Tax treatment (`[VERIFY with tax advisor]`):** Static FAQ note only; no tax calculation or reporting in v1.
8. **Eligibility reasons (`[VERIFY]`):** `TCS` ineligibility reason (`"Not in the exchange SLBM eligible list for the current series."`) is illustrative.
