# Functionality & Failure-State Test Report

**Test Date:** 6 December 2026  
**Methods Used:**
1. Existing automated suite (`npm run test:unit`, `npm run lint`, `npm run build`, `npm run test:e2e` — 15 Playwright tests across `390×844` and `1440×900`).
2. Dedicated live Playwright audit script (`audit_runner.mjs` against `vite preview` at `http://127.0.0.1:4174`) testing happy path, navigation, invalid inputs, double-lending, and all failure states `F1`–`F7`.

---

## 1. Automated Suite Baseline

| Command | Result | Scope Covered |
|---|---|---|
| `npm run test:unit` | **PASS** | Scanned `26` `.tsx` UI files: `0` hardcoded numeric `₹` estimates, `0` raw `[VERIFY]` or wordmark placeholders |
| `npm run lint` | **PASS** | ESLint + TypeScript hooks rules (`0` errors/warnings) |
| `npm run build` | **PASS** | `tsc -b && vite build` (`2.83s`) |
| `npm run test:e2e` | **PASS (15/15)** | Mobile (`390×844`) & Desktop (`1440×900`) journeys (`Happy path`, `F1`–`F7`), `axe-core`, WCAG 2 contrast (`0` failures), reduced motion, `0px` border-radius, `0px` overflow |

---

## 2. Detailed Interaction Classification Matrix

**Classifications:**
- **Fully functional:** Works cleanly end-to-end in UI & state with accurate feedback.
- **Partially functional:** Works in the happy path but has an edge-case bug, state mismatch, or incomplete recovery.
- **UI-only simulation:** Visual/timer simulation with mock data and no real exchange/DP persistence.
- **Broken:** Fails to do what the control promises.
- **Not implemented:** Expected for production/real SLBM but absent in prototype.

| Feature / Interaction | Classification | Expected Behaviour | Actual Observed Behaviour | Verdict |
|---|---|---|---|---|
| **Home (`/`) entry & journey links** | **Fully functional** | Opens `/` with live portfolio summary & working links to `/holdings`, `/slbm`, `/stock/reliance`, `/slbm/lend/RELIANCE`, `/slbm/my-lending` | Renders cleanly at desktop & mobile; all links navigate with `0` console errors | **PASS** |
| **Holdings filter chips & sort** | **Fully functional** | `All (5)` / `Eligible (4)` / `Not eligible (1)` filter cards; sort updates order | Filter `Eligible (4)` showed `4` cards; sort by `Idle days` placed `ITC (420 days)` first | **PASS** |
| **Ineligible stock disclosure (`TCS`)** | **Fully functional** | Clicking `Not eligible` expands reason inline; `/stock/tcs` shows reason without SLBM lend CTA | Expanded reason inline (`02b`); `/stock/tcs` hides SLBM upsell banner (`03b`) | **PASS** |
| **Stock page Buy / Sell buttons** | **UI-only simulation** | Explicitly disabled in SLBM prototype | `Buy more` and `Sell` are `disabled` with explanatory caption (`03`) | **PASS** |
| **SLBM Landing `EarningsEstimator`** | **Fully functional** | Selecting stock or `1/2/3 months` updates rupee range and CTA `Lend <SYMBOL> now` | Selecting `RELIANCE` + `3 months` computed `₹960 – ₹1,408` (`05`) | **PASS** |
| **SLBM Landing `InverseCalculatorBand`** | **Fully functional** | Stock dropdown, lot slider, and tenure toggle update ₹0 vs Lending bar chart and CTA | Updates dynamically on change (`05b`) | **PASS** |
| **SLBM Landing Tenure Tier CTAs (`Lend in Jan 2027 series`)** | **Fully functional** | Clicking `Lend in Jan 2027 series` pre-selects `SLBS-JAN27` in the Order Ticket | Navigates to `/slbm/lend/RELIANCE?series=SLBS-JAN27`; `Jan 2027 series` has `aria-pressed="true"` | **PASS** |
| **Safety card & FAQ multi-open accordions** | **Fully functional** | Clicking `How settlement protection works` expands 3-column details (`slbm_safety_expanded`); FAQs allow multiple open simultaneously | Both expand cleanly (`06`) | **PASS** |
| **Order Ticket quantity stepper & `ITC` lot rounding** | **Fully functional** | `+`/`-` step by `lotSize`; typing `150` for `ITC` (`lotSize: 100`) rounds to `200` with notice | Rounded `150 → 200` and displayed amber notice (`07b`) | **PASS** |
| **Order Ticket invalid quantity (`0`, negative, non-numeric)** | **Fully functional** | Should show a clear validation message and disable `Review lending order` | Inline `role="alert"` error shown and `Review lending order` disabled | **PASS** |
| **Order Ticket invalid custom fee (`0`, `-1`, `>500`, blank)** | **Fully functional** | Should disable `Review lending order` and show an inline range error | Inline `role="alert"` error shown and `Review lending order` disabled; never retains old valid fee | **PASS** |
| **Review & Consent gating** | **Fully functional** | `Place lending order` disabled until consent checkbox is checked | Confirmed disabled before check, enabled after check (`08`) | **PASS** |
| **Duplicate order / double-click `Place`** | **Fully functional** | Double-clicking `Place lending order` creates only 1 order via `idempotencyKey` | Created 1 order and fired `slbm_order_placed` once | **PASS** |
| **Happy path lifecycle (`Submitted → Pending → Matched → Active`)** | **UI-only simulation** | Transitions automatically via `1.5s` and `4.0s` + `0.9s` timers | Reached `Pending` (`10`), `MATCHED` (`11`), `Active` (`11b`) smoothly | **PASS** |
| **Free share deduction after Active lend** | **Fully functional** | Lending `88` `RELIANCE` shares should reduce available shares in `/holdings` and ticket | After `RELIANCE` became `Active`, `/holdings` showed `0 available · 12 pledged · 88 lent` and prevented duplicate lending | **PASS** |
| **Pending order `Modify fee` & `Cancel order`** | **Fully functional** | Inline editor previews updated ₹ range (`10b`) and saves; `Cancel order` moves to `Cancelled` (`10c`) | Updated fee with toast; `Cancel order` transitioned cleanly (note: `What happens next` on `Cancelled` uses generic copy) | **PASS** |
| **F1: Rejected (pledged shares)** | **Fully functional** | Triggers when `qty > freeQty` (natural `100` RELIANCE) or via Demo controls (`13`); `Adjust to 88 shares` pre-fills `/slbm/lend/RELIANCE?qty=88` | Error banner, timeline `Rejected at validation`, and 1-tap `Adjust to 88 shares` worked cleanly | **PASS** |
| **F2: Unmatched / Expired** | **Fully functional** | Transitions `Pending → Expired` (`14`); `Lower fee to 1.4%` restarts matching (`forceHappy=true`) → `Active`; `Set alert` & `Cancel` work | Neutral warn banner `"No borrower yet. This is normal."`, live lower-fee ₹ estimate, and recovery all worked | **PASS** |
| **F3: Partial Match** | **Fully functional (simulated)** | `Keep pending` retains unmatched qty; `Cancel remainder` moves matched to `Active`; `Lower fee for remainder` retries matching | All 3 actions verified in Playwright (`Keep pending` keeps 36 open, `Lower fee for remainder` re-matches to `Active`, `Cancel remainder` releases 36) | **PASS** |
| **F4: Shares Unavailable** | **Partially functional** | Disables `Review lending order` (`16`) and restores on `Refresh free quantity` | CTA disabled & refresh worked, though qty input still displays `88` while `Free: 0 / 100` | **PASS** |
| **F5: Recall Modal & Recalled state** | **Fully functional (simulated)** | `RecallModal` traps focus, collects reason, preserves elapsed progress, shows `Recalled` banner on `OrderStatusPage`, and settles to `Closed` | Verified in Playwright (`Series progress: 12 / 88 days`, `Recall processing (F5)` banner, `Simulate recall settlement` → `Closed & settled` restoring `availableQty`) | **PASS** |
| **F6: No Eligible Shares empty state** | **Fully functional** | `/slbm` hides ticket preview, estimator, eligible list & disables series CTAs when `0` eligible shares exist | Verified in Playwright (`Ticket preview unavailable`, `3` disabled `No eligible shares` buttons, `Restore sample holdings`) | **PASS** |
| **F7: Network Timeout Checking** | **Fully functional** | Displays `"We're checking if your order went through"` (`19`) and resolves without duplicate | Resolved to `Pending → Active` with 1 order | **PASS** |
| **Closed order repeat lend / `Lend again` CTA** | **Fully functional** | `Closed` tab in `My Lending` provides `Lend again` CTA to prefill next lend | Verified `Lend again` button visible on `Closed` tab linking to `/slbm/lend/:symbol?qty=...&series=...` | **PASS** |
| **Real broker / depository / market-hours integration** | **Not implemented** | Real NSE SLBM order book, CDSL/NSDL eDIS pledge, and 9:15–3:30 market-hours gate | Client-side mock timers only | **N/A (Out of v1 scope)** |
