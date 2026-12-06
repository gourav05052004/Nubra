# QA Report — Nubra SLBM Prototype

**Date:** 6 December 2026  
**Viewports tested:** `390×844` (mobile) and `1440×900` (desktop)  
**Test commands:** `npm run test:unit`, `npm run lint`, `npm run build`, `npm run test:e2e` (15/15 Playwright tests passing)

---

## 1. Automated Verification Matrix

| Check | Status | Evidence |
|---|---|---|
| A1: No raw `[wordmark placeholder]`, `NUBRA [placeholder]`, or inline `[VERIFY]` in visible UI | **PASS** | `tests/unit/noHardcodedEstimates.mjs` (`25` UI files scanned, `0` violations) |
| A2: Single source of truth (`estimateEarnings()`) for all ₹ estimates (`RELIANCE 88` = `₹960 – ₹1,408`) | **PASS** | `tests/unit/noHardcodedEstimates.mjs` + `docs/screens/desktop-slbm-landing.png`, `desktop-holdings.png`, `desktop-review.png` |
| A3: Equal-width square cells for tenure (1/2/3m) & fee options with visible separators | **PASS** | `docs/screens/desktop-order-ticket.png`, `mobile-order-ticket.png` |
| A4: Demo controls non-overlapping (docked side drawer on `>=1024px`, bottom sheet on mobile, footer padding) | **PASS** | `tests/e2e/audit.spec.ts` bounding-box assertions + `docs/screens/desktop-holdings.png` |
| A5: Hero right column & 1440px layouts balanced with no empty unanswered space | **PASS** | `docs/screens/desktop-slbm-landing.png`, `desktop-order-active.png`, `desktop-review.png` |
| C1: Happy path (`Holdings → Stock → SLBM → Ticket → Review → Place → Pending → Matched → Active → My Lending`) | **PASS** | `tests/e2e/journeys.spec.ts` (mobile & desktop) |
| C1: F1 rejected + `"Adjust to 88 shares"` re-place succeeds | **PASS** | `tests/e2e/journeys.spec.ts` + `docs/screens/desktop-f1-rejected.png` |
| C1: F2 unmatched + lower-fee | **PASS** | `tests/e2e/journeys.spec.ts` + `docs/screens/desktop-f2-unmatched.png` |
| C1: F3 partial match + all 3 actions (`Keep pending`, `Cancel remainder`, `Lower fee for remainder`) | **PASS** | `tests/e2e/journeys.spec.ts` (mobile & desktop) |
| C1: F4 unavailable (CTA disabled + refresh), F5 recall modal, F6 empty state, F7 timeout | **PASS** | `tests/e2e/journeys.spec.ts` (mobile & desktop) |
| C1: Double-click `Place` creates exactly 1 order; ITC lot rounding (`150 → 200` + message); RELIANCE `Max = 88` | **PASS** | `tests/e2e/journeys.spec.ts` (mobile & desktop) |
| C1: Deep links (`/slbm`, `/holdings`, `/stock/reliance`, `/slbm/lend/RELIANCE`, `/slbm/review`, `/slbm/my-lending`), reload-safety, graceful `/slbm` redirect on missing order (`/slbm/order/bogus`), and friendly not-found states (`/stock/xyz`, unknown paths) | **PASS** | `tests/e2e/journeys.spec.ts` (mobile & desktop) |
| C1: Event log fires PRD §4.4 events with no duplicate `slbm_order_placed` | **PASS** | `tests/e2e/journeys.spec.ts` |
| C2: Zero console errors/warnings; zero horizontal overflow; `border-radius: 0px` on all elements | **PASS** | `tests/e2e/audit.spec.ts` |
| C2: `IBM Plex Sans` (headings) and `IBM Plex Mono` (body/figures) loaded via `document.fonts` | **PASS** | `tests/e2e/audit.spec.ts` |
| C2: Visible focus ring on tab-through; modals trap focus & close on `Escape`; FAQ multi-open | **PASS** | `tests/e2e/audit.spec.ts` & `tests/e2e/journeys.spec.ts` |
| C2: `axe-core` zero serious/critical violations | **PASS** | `tests/e2e/audit.spec.ts` (mobile & desktop) |
| C2: `prefers-reduced-motion` shows static finished states | **PASS** | `tests/e2e/audit.spec.ts` |
| C3: WCAG 2 contrast (`>=4.5:1` normal, `>=3:1` large) across all routes & status banners | **PASS** | `docs/screens/contrast-results.json` (`0` failures) |
| C4: Visual review of `/docs/screens/*.png` at `390px` & `1440px` | **PASS** | Visual inspection fixed mobile `ReviewPage` receipt row wrapping & `OrderTicketPage` quantity input sizing |
| C5: `npm run build`, `npm run lint`, and Playwright suite pass | **PASS** | All commands exited with code `0` (`15/15` E2E tests passed) |

---

## 2. Contrast Audit Results (C3)

- **WCAG 2 AA:** **0 failures** across all routes (`/holdings`, `/stock/reliance`, `/slbm`, `/slbm/lend/RELIANCE`, `/slbm/review`, `/slbm/order/:id` including `Pending`, `Active`, `F1 Rejected`, `F2 Unmatched`, `/slbm/my-lending`) at both `390×844` and `1440×900`.
- **APCA Body Text (`Lc 75` target):** **0 misses** (`apcaMissCount: 0` in `contrast-results.json`). All primary (`#000000`), secondary (`#323232`), muted (`#4c4c4c`), inverse (`#fcfcfd` on `#141314`), and status text pairs (`#a61b1b` on `#f1dcd6`, `#7a4a00` on `#efe2c4`, `#1f6b3a` on `#d9e8dc`) meet or exceed `Lc 75`. The `"Recommended"` tag was updated to `14px` weight `500` using `--text` (`#000000`) on `--ground` (`#f4f1ea`) with a square `--accent` (`#0068ad`) border (`WCAG 2 18.7:1`, `APCA Lc > 99`).

---

## 3. Decisions & Known Issues

- All design and engineering decisions are logged in [DECISIONS.md](./DECISIONS.md).
- **Known prototype limitations:**
  - In `fullPage: true` Playwright screenshots, `position: fixed` elements (`Demo controls` collapsed button) are rendered at their `scrollY = 0` viewport offset (`bottom: 16px`), which visually sits over mid-page content in full-page stitched captures; at runtime, `pb-24` on `AppFooter` and `pb-20` on mobile `OrderTicketPage` ensure the launcher never obscures footer text or primary CTAs when scrolled.
  - All holdings, price series, fee bands, and settlement participant marks remain illustrative mock data.

## 4. Post-Audit Upgrade Verification (6 December 2026 — v2)

After implementing Phases 1–3 (consistent share accounting, strict ticket validation, `F6` empty-state consistency, `?series=` prefill, `F3` remainder re-matching, `F5` `Recalled` banner + simulated settlement, NSE SLBS `₹/share` per-share fees, fixed monthly series `SLBS-JAN27/FEB27/MAR27`, lot size `1`, `Lend again` CTA, and refined analytics):

- **`npm run test:unit`:** **PASS** (`26` UI `.tsx` files scanned — `0` hardcoded numeric `₹` estimates, `0` raw `[VERIFY]`/wordmark placeholders).
- **`npm run lint`:** **PASS** (`0` errors, `0` warnings).
- **`npm run build`:** **PASS** (`tsc -b && vite build`).
- **`npm run test:e2e`:** **PASS (`15/15`)** across `390×844` mobile and `1440×900` desktop, including new assertions for share accounting (`0 available · 12 pledged · 88 lent`), invalid qty/fee inline errors + disabled CTA, `?series=SLBS-JAN27` prefill, `F6` full-page empty state, `F3` remainder recovery, `F5` `Recalled` banner + simulated settlement, and `Lend again` on `Closed` orders.
- **WCAG 2 AA Contrast:** **0 failures** (`docs/screens/contrast-results.json`).

---

## Live deployment

**URL:** `https://nubra-omega.vercel.app/`  
**Date:** 6 December 2026  
**Viewports tested:** `390×844` (mobile) and `1440×900` (desktop)  
**Screenshots:** [`/docs/screens/live/`](./screens/live/) (`20` full-page captures)

| Check | Mobile (`390×844`) | Desktop (`1440×900`) | Evidence |
|---|---|---|---|
| Direct route `/` (`→ /holdings`) | **PASS** | **PASS** | HTTP `200`, `#root` rendered, `0px` overflow |
| Direct route `/holdings` | **PASS** | **PASS** | HTTP `200`, `mobile-holdings.png`, `desktop-holdings.png` |
| Direct route `/stock/reliance` | **PASS** | **PASS** | HTTP `200`, `mobile-stock-reliance.png`, `desktop-stock-reliance.png` |
| Direct route `/slbm` | **PASS** | **PASS** | HTTP `200`, `mobile-slbm.png`, `desktop-slbm.png` |
| Direct route `/slbm/lend/RELIANCE` | **PASS** | **PASS** | HTTP `200`, `mobile-ticket.png`, `desktop-ticket.png` |
| Direct route `/slbm/review` | **PASS** | **PASS** | HTTP `200`, `#root` rendered, `0px` overflow |
| Direct route `/slbm/my-lending` | **PASS** | **PASS** | HTTP `200`, `mobile-my-lending.png`, `desktop-my-lending.png` |
| Direct route `/slbm/order/bogus` (graceful redirect) | **PASS** | **PASS** | HTTP `200`, redirects to `/slbm` without crash |
| Hard refresh on `/slbm/review` | **PASS** | **PASS** | `Place lending order` visible post-reload, `0px` overflow |
| Hard refresh on `/slbm/order/:id` | **PASS** | **PASS** | Active order state preserved post-reload, `0px` overflow |
| Happy path (`Holdings → Stock → SLBM → Ticket → Review → Place → Pending → Matched → Active → My Lending`) | **PASS** | **PASS** | `mobile-review.png`, `desktop-review.png`, `mobile-order-active.png`, `desktop-order-active.png` |
| F1 rejected + `Adjust to 88 shares` via Demo controls | **PASS** | **PASS** | `mobile-f1-rejected.png`, `desktop-f1-rejected.png` (`qty=88`) |
| F2 unmatched + `Lower fee` via Demo controls | **PASS** | **PASS** | `mobile-f2-unmatched.png`, `desktop-f2-unmatched.png` |
| F3 partial match + `Keep pending` via Demo controls | **PASS** | **PASS** | `mobile-f3-partial.png`, `desktop-f3-partial.png` |
| Zero console / page errors | **PASS** | **PASS** | `0` console errors, `0` uncaught page errors |
| Zero failed network requests (404s for fonts/assets) | **PASS** | **PASS** | `0` HTTP ≥ 400 responses or failed requests |
