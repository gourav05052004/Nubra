# Architecture & Design Decisions — Nubra SLBM Prototype

This document records the engineering and design decisions made during the defect fixes (Part A), UI enhancements (Part B), and automated self-testing (Part C), strictly within `/docs/DESIGN.md` and `/docs/Nubra_SLBM_PRD.md`.

## Part A: Defect Fixes

1. **Typographic Wordmark & Favicon (`AppHeader.tsx`, `AppFooter.tsx`, `index.html`)**
   - Replaced `[wordmark placeholder]` and `NUBRA [placeholder]` with a square-block ledger mark (`16px × 16px` solid square with inset cutout) + `NUBRA` in IBM Plex Sans 600.
   - Added an inline SVG square-ledger favicon in `index.html` matching the wordmark.

2. **Illustrative Tag & Tooltip (`IllustrativeTag.tsx`)**
   - Removed every inline `[VERIFY]` string from the visible UI (`holdings.ts`, `HoldingsPage.tsx`, `SlbmLandingPage.tsx`, `OrderTicketPage.tsx`, `ReviewPage.tsx`, `MyLendingPage.tsx`, `RecallModal.tsx`, `EarnVsGiveUpCard.tsx`, `SafetyCard.tsx`, `AppFooter.tsx`, `orderMachine.ts`).
   - Replaced with `<IllustrativeTag />`: either a compact square `"Illustrative"` badge or a `44px` accessible info button that opens a square tooltip `"Illustrative. To be confirmed with compliance."` on click/hover/focus and closes on `Escape`. The full `[VERIFY]` compliance checklist remains in `README.md`.

3. **Single Source of Truth for Estimates (`estimate.ts`, `tests/unit/noHardcodedEstimates.mjs`)**
   - Replaced the hardcoded `₹949 – ₹1,392` in the hero mock ticket with live `estimateEarnings()` calls using the exact `holdings.ts` inputs (`RELIANCE` 88 shares @ `₹2,950`, `[1.5, 2.2]`, `90` days = `₹960 – ₹1,408`).
   - Added a unit test (`npm run test:unit`) that scans `src/components` and `src/pages` for hardcoded rupee estimate strings and verifies `estimateEarnings()` consistency across all surfaces.

4. **Equal-Cell Segmented Controls (`OrderTicketPage.tsx`, `EarningsEstimator.tsx`, `SlbmLandingPage.tsx`)**
   - Tenure options (`1 month`, `2 months`, `3 months`) and fee options (`Market-based`, `Set my own`) use equal-width grid cells (`grid-cols-3` / `grid-cols-2`) with visible `1px --hairline` separators, uniform height, `2px --text` border + `Check` icon for selected state, and `--accent` (`#0068ad`) reserved exclusively for the `"Recommended"` tag.

5. **Non-Overlapping Demo Controls (`DemoControls.tsx`, `App.tsx`, `AppFooter.tsx`)**
   - On desktop (`>= 1024px`), `DemoControls` renders as a `320px` docked right-hand side drawer that resizes the main page container (`lg:pr-[320px]` when open) so it never covers content. When collapsed, a compact square launcher sits at bottom-right with generous footer bottom padding (`pb-24`) so it never overlaps footer text.
   - On mobile (`< 1024px`), `DemoControls` opens as a square bottom sheet (`max-h-[75vh]`) with backdrop and `Escape` key support.

6. **Hero & 1440px Layout Balance**
   - Balanced the landing hero right column with a larger live cycling browser-framed ticket + an earnings accrual step chart underneath, and balanced `OrderStatusPage` and `ReviewPage` at `1440px` using 12-column grids where appropriate.

## Part B: UI Enhancements

7. **Ledger-Grid Texture & Global Polish (`index.css`, `Toast.tsx`, `AnimatedINR.tsx`)**
   - Added `.ledger-grid-bg` (`4%` opacity `24px` square grid) strictly on the `--ground-alt` hero and process bands.
   - Primary buttons invert on hover (`#0f0f0e` fill → `#f4f1ea` fill with `#0f0f0e` text and `1px --text` border).
   - Added `150ms` route transitions (fade + `8px` rise), one-time count-up on key ₹ figures, skeleton loaders for `1.5s` `Submitted`/`Checking` states, and square toasts for order actions (`cancelled`, `fee lowered`, `alert set`, `recall requested`). All motion respects `prefers-reduced-motion`.
   - Lucide icons configured globally at `1.5` stroke with square caps and miter joins.

8. **Hand-Built Neutral SVG Charts (`Charts.tsx`)**
   - All charts (hero accrual step chart, inverse-ground monthly accrual bar chart, holdings sparklines, stock price chart, My Lending cumulative area chart) are hand-built SVGs using only neutral tokens (`--text`, `--text-3`, `--surface`, `--ground-alt`, `--text-inverse`) and SVG `<pattern>` hatching to separate series, with Mono axis labels and `aria-label` + `<desc>`.

9. **Interactive Process Act & Inverse Calculator (`HowItWorksAct.tsx`, `InverseCalculatorBand.tsx`)**
   - Upgraded the 3-step process into an interactive/scroll-linked 3-node SVG diagram (`You → Clearing corporation → Borrower`) showing shares out, collateral in, and fee returning, with a static 3-panel fallback under `prefers-reduced-motion`.
   - Added an inverse-ground (`#141314`) calculator band comparing `Idle shares: ₹0` vs `Lending: est. ₹X – ₹Y` with a lot-based quantity slider, tenure chips, monthly accrual bar chart, and `slbm_estimator_used` tracking.

10. **Order Ticket Quantity Input & Lot Rounding (`OrderTicketPage.tsx`)**
    - Added an editable numeric input inside the lot stepper so users can type a custom share quantity (e.g., `150` for `ITC`); on blur or Enter it rounds to the nearest lot (`100` or `200`) and displays a live lot-rounding message.
    - Added read-only visuals: lock-in timeline bar, fee-vs-market-band gauge with illustrative `High`/`Medium`/`Low` match likelihood, and `"You can't sell these shares meanwhile"` block.
