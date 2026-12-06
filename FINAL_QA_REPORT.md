# Final QA & Domain Verification Report — Nubra SLBM Prototype

**Project:** Nubra Product Management Intern Take-Home Assignment — *SLBM Page & First Lending Order Journey*  
**Live Deployment:** https://nubra-five.vercel.app/ *(HTTP 200 verified, public access, no login)*  
**GitHub Repository:** https://github.com/gourav05052004/Nubra  
**Verification Date:** December 7, 2026

---

## 1. Bugs Fixed (Across Audit & Refinement Rounds)

1. **Consistent Share Accounting (`src/state/store.ts`):** Implemented `reconcileHoldingsWithOrders()` tracking `total`, `pledged`, `reserved`, `lent`, and `available` quantities idempotently across all order states (`Submitted`, `Checking`, `Pending`, `PartiallyMatched`, `Matched`, `Active`, `Recalled`, `Closed`, `Cancelled`, `Rejected`, `Expired`). Prevents double-lending and restores balances on cancellation/rejection/expiry/settlement.
2. **Order Ticket Validation (`src/pages/OrderTicketPage.tsx`):** Added strict inline validation for quantity and `₹/share` fee; disabled **`Review lending order`** when invalid; eliminated silent retention of old valid values.
3. **Consistent `F6` Empty State (`src/pages/SlbmLandingPage.tsx`):** When no eligible shares exist (`demoNoEligible`), all stock-specific estimates and lending CTAs are hidden across the landing page in favour of a unified empty state.
4. **Contract Series Preservation (`src/components/EarningsEstimator.tsx`, `src/pages/OrderTicketPage.tsx`):** Navigating from the SLBM landing estimator to `/slbm/lend/:symbol?series=...` preserves the selected contract series.
5. **Partial Match (`F3`) Recovery (`src/state/orderMachine.ts`, `src/pages/OrderStatusPage.tsx`):** **`Keep pending`** retains unmatched quantity; **`Lower fee for remainder`** triggers a fresh simulated matching attempt on the remainder; **`Cancel remainder`** cancels only the unmatched portion while preserving the matched/active shares.
6. **Recall Lifecycle (`F5`) (`src/pages/MyLendingPage.tsx`, `src/pages/OrderStatusPage.tsx`):** Added `Recalled` banner preserving elapsed lending progress, removed unsupported guaranteed `T+2` wording, and implemented simulated recall settlement to `Closed`.
7. **Stale Toast Bleed & Accessibility (`src/state/store.ts`, `src/components/DemoControls.tsx`):** Cleared stale toasts on `placeOrder()` so prior notifications do not appear on new Order Status screens; fixed `axe-core` `label-content-name-mismatch` on `Demo controls`.

---

## 2. Product & UI/UX Improvements

- **Typography Separation:** `IBM Plex Sans` for headings, prose, explanations, risk disclosures, and buttons; `IBM Plex Mono` (`tabular-nums`) for stock symbols, rupee values, quantities, timestamps, and uppercase tags.
- **Holdings Context Accuracy:** Opportunity banner dynamically clarifies `"Potential estimate across your eligible holdings"` when the `Not eligible` filter is active; distinct state pills for `Total`, `Available`, `Pledged`, `Reserved`, and `Lent`.
- **Transparent Gross vs. Charges Breakdown:** Both `EarningsEstimator` and `ReviewPage` explicitly separate `Est. gross lending fee` from `Platform charges` and `Exchange / clearing charges` (`Not calculated in this prototype`), never displaying `₹0` for unknown charges.
- **Consent & Status Clarity:** Disabled Review CTA reads `"Please acknowledge the lending risks to continue"` until consent is checked; `Rejected` / `Cancelled` / `Expired` timelines explicitly label unreached stages as `Not reached`; `Pending` uses subtle amber styling.
- **Subtle Demo Controls:** Softened floating `Demo controls` trigger so it stays accessible without visually competing with primary CTAs.

---

## 3. Financial Accuracy & Official Sources Consulted

Researched official **NSE India** (`nseindia.com`) and **NSE Clearing Limited (NCL)** (`nseclearing.in`) SLBS documentation:

| Parameter | Official NSE / NCL SLBS Rule | Prototype Representation |
|---|---|---|
| **Fee Quotation** | Quoted in `₹ per share` (price-time priority order matching) | Replaced annualised `% p.a.` with `₹/share` across all screens |
| **Contract Series** | 12 monthly series (`01`–`12`), reverse-leg on **1st Tuesday** of expiry month (subject to applicable settlement calendar); shorter `R3` (`T+3`) series for F&O stocks | Fixed monthly series (`SLBS-JAN27`: `05 Jan 2027`, `SLBS-FEB27`: `02 Feb 2027`, `SLBS-MAR27`: `02 Mar 2027`). Other variants (`R3` and full 12-month series) are explicitly outside simulated v1 scope. |
| **Permitted Lot Size** | `1` share | All eligible stocks use lot size `1` (removed unsupported ITC 100-lot assumption) |
| **Trading Hours** | `9:00 AM – 5:00 PM IST` (SLBS segment) | Reflected in documentation & FAQ context |
| **Early Recall** | Placed as Early Recall order on SLBS terminal; 1st leg settles `T+1` (not instant); `R3` series excluded | Simulated recall processing & settlement; no instant or guaranteed `T+2` claim |
| **Borrower Default** | NCL reverse-leg auction (`Settlement Type 'Q'`), followed by financial close-out | Framed as governed by clearing rules & auction/close-out mechanisms |
| **Corporate Actions** | Cash dividends debited from borrower & passed to lender; stock splits adjusted; bonuses/mergers trigger mandatory foreclosure with pro-rata fee refund | `EarnVsGiveUpCard` explicitly separates cash dividends from bonus/merger foreclosure rules |

---

## 4. Test Results & Responsive Audit

All checks were run after the final code edit:

- **`npm run test:unit`** (`tests/unit/noHardcodedEstimates.mjs`): **PASS** (26 UI files scanned, 0 hardcoded estimates, 0 `[VERIFY]`/wordmark placeholders).
- **`npm run lint`** (`eslint .`): **PASS** (0 errors).
- **`npm run build`** (`tsc -b && vite build`): **PASS**.
- **`npm run test:e2e`** (`playwright test`): **15/15 PASS** across:
  - Desktop (`1440×900`) and Mobile (`390×844`) viewports
  - `axe-core` WCAG 2 AA audit (0 serious/critical violations)
  - `0px` horizontal overflow check across all routes
  - Happy path, `F1`–`F7` failure/edge flows, validation, idempotency, reduced-motion, and event logging
  - Fresh screenshots captured in `docs/screens/`

---

## 5. Remaining Limitations & Items Requiring Compliance / Ops Confirmation

### Remaining Prototype Limitations
- **Simulated Exchange & Depository:** All order matching, share blocking, and settlement transitions are client-side simulations in Zustand + `sessionStorage` (no live NSE SLBS, NCL, or CDSL/NSDL integration).
- **Static Mock Portfolio:** Uses 5 sample holdings (`ITC`, `RELIANCE`, `INFY`, `HDFCBANK`, `TCS`) with illustrative prices and fee bands.

### Items Requiring Compliance & Operations Confirmation Before Production
1. **Exact Nubra Brokerage / Platform Fee Schedule:** Currently labelled `"Not calculated in this prototype"` / `"Subject to confirmation"`.
2. **Statutory Charges & GST Breakdown:** Exchange transaction charges, NCL clearing charges, DP pledge/block charges, and GST treatment.
3. **Final Legal & Risk Disclosure Copy:** Wording for central counterparty protection, borrower default auction/close-out, and corporate action foreclosure/pro-rata fee refunds.
4. **Early Recall Eligibility & Cut-off Windows:** Exact operational cut-off times and series eligibility (`01`–`12` vs `R3`).
5. **Tax Reporting:** Capital gains / other-income tax treatment for SLBM fees (out of scope for v1).

---

## 6. Official References

1. **NSE India — Securities Lending and Borrowing Scheme (SLBS) Product & Contract Specifications:** Trading hours (`9:00 AM – 5:00 PM IST`), permitted lot size (`1` share), monthly series (`01`–`12`), first-Tuesday reverse-leg schedule, and `R3` shorter-tenure series (`nseindia.com`).
2. **NSE Clearing Limited (NCL) — SLBS Settlement, Early Recall, Default & Corporate Actions:** `T+1` first-leg settlement, Early Recall order mechanics, reverse-leg auction (`Settlement Type 'Q'`) / close-out, and dividend pass-through vs. mandatory foreclosure rules (`nseclearing.in`).
