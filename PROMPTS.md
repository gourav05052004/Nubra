# Prompts Used to Build This Prototype

## Primary Build Prompt (Verbatim)

```text
ROLE
You are a senior product engineer and designer building a clickable prototype for a
Product Management Intern take-home case at Nubra (an Indian broking app). The journey
is "SLBM page & first lending order journey". Evaluators care about how the problem and
journey are framed, not build polish, but the prototype must be clean, working and
fully clickable.

SOURCE OF TRUTH (read all three completely before doing anything)
1. /docs/Nubra_SLBM_PRD.md           -> WHAT to build: problem, flow, screens, failure
                                        states, order lifecycle, metrics/events, copy intent
2. /docs/Nubra_SLBM_Tech_Stack.md    -> HOW to build: Section A (prototype stack) only.
                                        Ignore Section B (production reference).
3. /docs/DESIGN.md                   -> HOW IT LOOKS: tokens, type, components, page map,
                                        in-app screens, accessibility, CSS variables

Conflict rules: DESIGN.md wins on visuals, the PRD wins on behaviour and content, the
Tech Stack wins on tooling. Anything marked [VERIFY] in the files is an unconfirmed
assumption: build it, but show it as illustrative and never state it as regulatory fact.
Do not invent rules, fees, tax treatment or guarantees beyond what the files say.

PROCESS
1. Read the three files. Write a short implementation plan (screens, routes, state
   machine, components, mock data, build order) and save it as /docs/PLAN.md. Then
   proceed to build without waiting, unless something is blocking.
2. Scaffold: Vite + React 18 + TypeScript + Tailwind + shadcn/ui, React Router, Zustand
   (or Context), Framer Motion (light use), lucide-react. Mock data only; no backend.
3. Implement tokens first (CSS variables and Tailwind config from DESIGN.md section 9),
   including the global 0px radius override so shadcn components never render rounded.
   Load IBM Plex Sans (500/600) and IBM Plex Mono (400/500) with the fallback stacks.
4. Build the screens in the order below, then the failure states, then the demo controls.
5. Run the app, open it in the browser tool, and test every flow at 390px and 1440px
   widths. Fix issues. Run build and lint until clean.
6. Write /README.md and /PROMPTS.md (see Deliverables).

ROUTES AND SCREENS (mobile-first at 390px; must also look right at 1440px)
- /holdings: 5 holdings as inset cards. Eligible ones show a square "Earn on idle shares"
  chip. Not-eligible ones show a muted "Not eligible" label with a reason on tap.
- /stock/reliance: stock page with a banner "You hold 100 shares. Lend them and earn
  about ₹X" leading to /slbm (only shown when eligible).
- /slbm: the SLBM landing page following the DESIGN.md section 5 page map exactly
  (header, hero with browser-framed screenshot of the ticket, placeholder logo row,
  3 feature rows, 3-step process, testimonials, pricing/tenure options, FAQ with 6
  multi-open accordions, closing banner, footer with risk disclosure). Hero headline:
  "Earn a fee on shares you already hold." Include the personalised estimator ("Your
  eligible shares could earn about ₹X over 3 months", shown as a range, labelled
  "estimate, not guaranteed", with a data timestamp), the Is-it-safe card, and the
  side-by-side "What you earn / What you give up" card, with equal visual weight.
  Include an empty state for users with no eligible shares (failure state F6).
- /slbm/lend/:symbol: order ticket as a bottom sheet on mobile and a side panel or
  centred sheet on desktop. Exactly three decisions: quantity (stepper in lots plus a
  "Max eligible" button), tenure (square segmented control, 1/2/3 months, one tagged
  "Recommended" in the accent colour), fee ("Market-based (recommended)" default with a
  "Set my own" toggle). Live summary card in Mono: shares locked, estimated earnings
  range in ₹, lock-in end date, and "You can't sell these shares meanwhile".
- /slbm/review: plain-language summary, charges placeholder, required consent checkbox
  in plain words about the trade-offs; primary button disabled until checked.
- /slbm/order/:id: order status page with the vertical timeline (Submitted, Pending,
  Matched, Active), a "What happens next" inset card, and Modify fee / Cancel on pending.
- /slbm/my-lending: square segmented tabs Active / Pending / Closed, earned-to-date,
  return date, "Request recall" with an impact explanation modal.

ORDER STATE MACHINE (single source of truth, in state/orderMachine.ts)
Draft -> Submitted -> Pending -> Matched | PartiallyMatched | Rejected | Expired
-> Active -> Closed. Also Cancelled and Recalled. Every screen reads from this machine.
Use an idempotency key on placement so double-tapping "Place order" never creates two
orders. Simulate latency (about 1.5s to accept, about 4s to match) with timers.

FAILURE AND EDGE STATES (all must be reachable and visually distinct)
- F1 Order rejected: error banner "12 of your 100 shares are pledged" with a one-tap
  "Adjust to 88 shares" that reopens the ticket prefilled with 88. (Seed RELIANCE with
  12 pledged so this also occurs naturally when the user tries to lend 100.)
- F2 Expired/unmatched: warn banner "No borrower yet. This is normal." with "Lower fee
  to 1.4% (est. ₹X)", "Set alert" and "Cancel" actions. Framed as a market state, not
  an error.
- F3 Partial match: "60 of 100 matched, 40 pending" with a square two-segment quantity
  strip and actions: keep pending, cancel remainder, lower fee for remainder.
- F4 Shares unavailable at order time: inline warning, CTA disabled, auto-refresh of
  free quantity.
- F5 Recall requested: confirmation modal, status shown in My Lending.
- F6 No eligible shares: empty state per above.
- F7 Network/timeout on place: "We're checking if your order went through" state; no
  duplicate submit; auto-resolves to the real status.
Status is never conveyed by colour alone: always icon + text label + tinted banner
per DESIGN.md section 3.5.

DEMO CONTROLS (important for evaluators)
A small unobtrusive "Demo controls" button, bottom-right, opens a panel with: Happy path,
Force rejected (F1), Force unmatched/expired (F2), Force partial match (F3), Force
timeout (F7), Reset all data. A reviewer should see every state in under two minutes.

MOCK DATA (illustrative, label as such in the UI footer/disclosure)
Holdings: RELIANCE 100 qty (12 pledged), TCS 50 (not eligible), INFY 120, HDFCBANK 80
(eligible), ITC 500 (lot size 100, to demonstrate lot rounding). Use plausible
illustrative prices and annualised fee bands per eligible stock. Estimator in lib/
estimate.ts: estimated earnings = qty x price x annualised fee % x (tenure days / 365),
returned as a low-high range with a timestamp. Pure function, unit-testable.

ANALYTICS
Implement lib/track.ts logging to the console and to a visible event-log tab inside the
Demo controls panel. Fire the events listed in PRD section 4.4 at the right moments:
slbm_entry_viewed, slbm_entry_clicked, slbm_landing_viewed, slbm_safety_expanded,
slbm_estimator_used, slbm_lend_tapped, slbm_ticket_opened, slbm_ticket_field_changed,
slbm_consent_checked, slbm_order_placed, slbm_order_rejected{reason},
slbm_order_matched, slbm_order_expired, slbm_recall_requested.

DESIGN RULES (from DESIGN.md; do not drift)
- Colours: ground #f4f1ea, alt band #b9dbfd, inverse #141314, surface #ebe8e2, text
  #000/#323232/#4c4c4c, accent #0068ad, primary button #0f0f0e with #fcfcfd label.
- Accent has ONE job: the single recommended option on a screen, plus focus rings.
  Never use accent text on the #b9dbfd band (fails contrast); use primary text there.
- IBM Plex Sans 500 for headings; IBM Plex Mono for body and every figure, with tabular
  numerals. Landing hero headline 112px desktop / 84px mobile with hand-set line
  breaks; in-app screens use the smaller scale. Minimum text size 13px.
- 0px corners everywhere, square buttons, inset cards, no section dividers, no shadows
  at rest. Same 24px page margin on both sides at every width, no horizontal scroll.
- Visible keyboard focus on all controls, 44px minimum tap targets, visible labels (no
  placeholder-only fields), prefers-reduced-motion respected.
- No photos, logos, avatars or testimonials are provided. Use clearly labelled
  placeholders ("Placeholder: photo to come", "Fictional sample quote"). Never invent
  real-looking customers, partner endorsements or real exchange/regulator logos.
- Never imply guaranteed returns. All earnings are labelled as estimates.

DELIVERABLES
1. Working app in this workspace, runnable with `npm install && npm run dev`, passing
   `npm run build` and lint.
2. /docs/PLAN.md (the plan you wrote).
3. /README.md: what it is, how to run, route map, how to use the Demo controls to see
   F1, F2 and F3, and a list of every item marked [VERIFY] that is shown as illustrative.
4. /PROMPTS.md: log the prompts used to build this, including this one verbatim and any
   follow-ups (the case requires AI-tool prompts to be submitted).
5. A short final summary: what is built, what was left out and why, and any deviations
   from the three docs with reasons.
```

## Follow-up Prompts

1. `continue` — Resumed after launching the background Vite dev server (`npm run dev -- --port 5173`).


---

## Prompt 2 — Defect Fixes, UI Enhancements & Playwright Self-Test

```text
CONTEXT
The Nubra SLBM prototype in this workspace builds and runs. Read /docs/DESIGN.md,
/docs/Nubra_SLBM_PRD.md and /README.md again before starting. DESIGN.md remains the law:
0px corners, palette (#f4f1ea / #b9dbfd / #141314 / #ebe8e2, text #000/#323232/#4c4c4c,
accent #0068ad with ONE job: the single recommended option + focus rings), IBM Plex Sans
for headings and IBM Plex Mono for body and every figure (tabular numerals), no section
dividers, no shadows at rest, status never by colour alone, honest placeholders, no
guaranteed-return language. Do not add anything outside the PRD in-scope list.

Do NOT ask me questions and do NOT ask me to test anything. Make decisions, log them in
/docs/DECISIONS.md, and test everything yourself (Part C).

PART A: FIX THESE DEFECTS FIRST (seen in screenshots)
A1. Remove raw placeholder text from the UI. Replace "[wordmark placeholder]" and
    "NUBRA [placeholder]" with a clean typographic wordmark (a square block + NUBRA in
    Plex Sans 600). Replace every inline "[VERIFY]" in the visible UI (e.g. "Lot size: 100
    [VERIFY]", "3 months [VERIFY]", "Shares stay yours [VERIFY]") with a small square
    "Illustrative" tag or an info icon that opens a tooltip: "Illustrative. To be
    confirmed with compliance." Keep the [VERIFY] list in README only.
A2. Single source of truth for numbers. The hero mock ticket shows RELIANCE 88 shares as
    ₹949–₹1,392 while Holdings and the ticket show ₹960–₹1,408. Every ₹ estimate in the
    app must come from estimateEarnings() with the same inputs. No hardcoded figures
    anywhere. Add a unit test that fails if any component renders a hardcoded estimate.
A3. Order ticket tenure control: make 1 / 2 / 3 months three EQUAL-width square cells
    with visible separators, same height, selected state = 2px border + check, accent only
    on the "Recommended" tag. Same equal-cell treatment for the fee options.
A4. Demo controls must never cover content. On >=1024px make it a slim docked side drawer
    that resizes the page content (or a collapsed handle that expands without overlapping
    primary controls); on mobile a bottom sheet. Add bottom padding to the footer so the
    launcher never overlaps text.
A5. Fill the hero's empty right-column space (see B2) so every empty area is answered by
    something. Check the same on every page at 1440px.

PART B: ENHANCE THE UI (richer, still on-system)
Constraint: no new hues. Depth comes from tone, scale, density, texture, data and motion.
Charts use neutrals only (text, text-3, surface, ground-alt, inverse); status colours are
reserved for status. Use patterns (hatch/solid/outline) to separate series. Charts are
hand-built SVG or Recharts styled square, Mono axis labels, with aria descriptions.
No photos exist: do not fake any. Use designed SVG artwork made from squares, ledger
grids and large numerals, and keep the labelled placeholders for photos/logos/avatars.
Lucide icons at 1.5 stroke with square caps and joins.

B1. Global polish: a refined wordmark and favicon; 150ms route transitions (fade + 8px
    rise); animated count-up on key ₹ figures (once, skipped under reduced motion);
    skeleton loaders for the 1.5s order states; square toasts for actions (cancelled,
    fee lowered, alert set, recall requested); strong hover/press/focus feedback on every
    control (primary buttons invert on hover, rows lift via tone shift, not shadow);
    a subtle ledger-grid texture (about 4% opacity, verified not to hurt legibility) on
    the hero and process bands only.
B2. Landing hero: keep the headline and estimate card. Replace the static mock with a
    larger live browser-framed ticket that auto-cycles every 6s through three states
    (qty change, tenure change, estimate updating) and is paused by hover/focus/reduced
    motion. Beneath/beside it add a compact "earnings accrual" step chart so the right
    column is filled and balanced against the headline. Key-number cards get big Mono
    figures and one-line captions.
B3. New "How lending works" act (replace or upgrade the 3-step process): a pinned,
    scroll-driven SVG diagram of three square nodes (You -> Clearing corporation ->
    Borrower) with animated paths: shares move out, collateral moves in, fee flows back
    to you; step numerals huge in Plex Sans. Hold each state long enough to read; reduced
    motion shows a static three-panel version.
B4. New interactive calculator band on the inverse ground: stock select, quantity slider
    (in lots), tenure chips; shows "Idle shares: ₹0" vs "Lending: est. ₹X to ₹Y" side by
    side in huge Mono figures, with a monthly accrual bar chart. Label "Estimate, not
    guaranteed" and the data timestamp. Fire slbm_estimator_used.
B5. Earn vs Give up: redesign as an equal-weight two-column ledger with icons and one-line
    plain-language rows (fee income, shares stay yours; cannot sell, voting rights,
    dividend treatment, recall timing), plus an "Is it safe?" strip showing who guarantees
    what as three labelled layers (Exchange clearing / Borrower collateral / Your
    ownership). Equal visual weight is mandatory.
B6. Holdings: add a summary strip (portfolio value, lendable value, est. 3-month
    potential, idle-days average), filter chips (All / Eligible / Not eligible), sort, a
    mini sparkline per stock, an "idle for N days" bar, and an inverse-ground banner
    "₹X waiting in idle shares" leading to /slbm. Keep chips and rows square and tonal.
B7. Stock page: add a square price chart (mock series) and a clear holding block; render
    the SLBM prompt as a proper inverse-ground module with the estimate and one action.
B8. Order ticket: add (a) a lock-in timeline bar from today to the end date with the fee
    accruing along it, (b) a "Your fee vs market band" gauge: min-to-max band with a marker
    for the chosen fee and a Match likelihood label (High / Medium / Low, illustrative)
    that changes as the fee moves, (c) lot-size hints and live validation messages, (d) the
    "You can't sell these shares meanwhile" block with an icon. Keep exactly three
    decisions; the extras are read-only visuals.
B9. Review: render as a receipt-style ledger slip (Mono, dotted leaders in the rows,
    totals aligned right) with the consent checkbox as a clearly framed required step.
B10. Order status: richer timeline with timestamps and a live "searching for a borrower"
    square-pulse indicator plus a match-window countdown; matched state shows a square
    "MATCHED" stamp (Mono, bordered, no rotation tricks that hurt legibility) and a
    next-steps card. Each failure state gets a distinct designed banner with icon + title
    + reason + one primary fix + one text action (F1, F2, F3, F4, F7 exactly as in the PRD).
B11. My Lending: each lend becomes a card with an accrual progress bar (days elapsed of
    tenure), earned-to-date count-up, return date, and an area chart of cumulative
    earnings; designed empty states (square-block SVG art) for Active/Pending/Closed.
B12. Responsive: re-verify everything at 390px and 1440px; at 390px stack charts and
    comparisons sensibly (not just taller), keep tap targets >=44px, hand-set headline
    line breaks, no orphaned words, no horizontal scroll, same 24px margins.

PART C: SELF-TEST (you do this; I will not)
The Chrome DevTools MCP failed before. Do not use it. Add Playwright as a project devDependency
(@playwright/test and @axe-core/playwright; run `npx playwright install chromium`).
Install nothing globally, and do not deploy or publish anything.
C1. Write e2e tests in /tests/e2e covering, at 390x844 AND 1440x900:
    - Happy path: Holdings -> Stock -> SLBM -> Ticket -> Review (consent gates button) ->
      Place -> Pending -> Matched -> Active -> My Lending shows it.
    - F1 rejected + "Adjust to 88" re-place succeeds; F2 unmatched + lower-fee; F3 partial
      + all three actions; F4 unavailable (CTA disabled + refresh); F5 recall modal; F6 empty
      state; F7 timeout auto-resolves without a duplicate order.
    - Double-click on Place creates exactly one order.
    - ITC lot rounding (150 -> 100 or 200 with a message); RELIANCE Max = 88.
    - Direct visits to /slbm/order/bogus and /stock/xyz show friendly not-found states.
    - Event log fires the PRD 4.4 events in a sensible order, including rejected/expired
      reasons, with no duplicate slbm_order_placed.
C2. Automated assertions on every route at both widths: no console errors or warnings; no
    horizontal overflow; computed border-radius is 0 on every element; headings resolve to
    IBM Plex Sans and body/figures to IBM Plex Mono (check document.fonts); visible focus
    ring on tab-through of ticket and consent; modals trap focus and close on Esc; FAQ allows
    several open; axe-core has zero serious/critical violations; reduced-motion emulation
    shows finished states with no looping animation; Demo controls never overlap content.
C3. Contrast: compute WCAG 2 ratios for every text/background pair in the rendered DOM
    (including all status banners) and report failures; fix any under 4.5:1 (3:1 for large
    text). Report APCA separately for body text (target Lc 75) and note any miss.
C4. Visual review: save full-page screenshots of every route/state at both widths to
    /docs/screens. Open and LOOK at them. Critique against DESIGN.md and this prompt (empty
    unanswered space, inconsistent numbers, text on the wrong ground, accent misuse, awkward
    breaks, overlaps). Fix and re-run, at most 3 rounds.
C5. `npm run build`, `npm run lint` and the Playwright suite must all pass.
C6. Write /docs/QA_REPORT.md: a table of every check with PASS/FAIL/NOT-RUN and evidence
    (test name or screenshot path), the contrast results, the decisions made, and any known
    issues left. Never mark something PASS unless a test or screenshot proves it.

FINAL OUTPUT
A short summary: what changed (Parts A and B), test results (Part C), anything not done and
why. Update /README.md (route map, Demo controls, new features) and append this prompt
verbatim to /PROMPTS.md.
```


---

## Audit & Production-Readiness Upgrade Prompts (v2 — Neubrutalist Cool Ledger + SLBS Mechanics)

1. **Neubrutalist 5-Color Redesign & Home Entry Hub:**
   - Replaced Warm Paper palette with the 5-color Neubrutalist Cool Ledger palette (`#04080F` Ink Black, `#507DBC` Glaucous, `#A1C6EA` Powder Blue, `#BBD1EA` Pale Sky, `#DAE3E5` Alabaster Grey), `2px` ink borders, and hard offset shadows.
   - Added a dedicated `/` Home entry hub (`src/pages/HomePage.tsx`) with live portfolio summary, 5-step journey map, and 4 trust questions.
2. **Audit-Driven Functional, Financial & Analytics Fixes (Phases 1–5):**
   - Implemented idempotent share accounting (`total`, `pledged`, `reserved`, `lent`, `available`) via `reconcileHoldingsWithOrders()` in `src/state/store.ts` to prevent duplicate lending of the same shares.
   - Replaced annualised `% p.a.` fees and rolling `30/60/90` day tenures with NSE SLBS-aligned per-share (`₹/share`) fees, fixed monthly contract series (`SLBS-JAN27/FEB27/MAR27`) with reverse-leg dates, permitted lot size `1`, separated gross fees from `Subject to confirmation` charges, and removed hardcoded `T+2` recall guarantees.
   - Fixed strict inline validation on `OrderTicketPage`, consistent `F6` empty state across `/slbm`, `?series=` prefill from `/slbm`, `F3` partial-match recovery (`Keep pending`, `Lower fee for remainder`, `Cancel remainder`), `F5` `Recalled` banner + simulated settlement + `Lend again` CTA, and refined analytics (`slbm_first_leg_settled`, `first_time` vs `repeat` lenders, recall reason tracking, `slbm_complaint_flagged`, `slbm_duplicate_blocked`, `slbm_balance_inconsistency`).


---

## Subsequent Iteration Prompts (Financial Accuracy, UI/UX Polish & Final Submission)

1. **Neubrutalist Cool Ledger Redesign & Home Hub:**
   - Applied the 5-color Neubrutalist Cool Ledger palette (`#04080F` Ink Black, `#507DBC` Glaucous, `#A1C6EA` Powder Blue, `#BBD1EA` Pale Sky, `#DAE3E5` Alabaster Grey) with sharp `0px` geometry, and created the `/` Home landing hub with the 5-step guided journey.
2. **Audit-Driven Functional & Financial Accuracy Fixes:**
   - Implemented idempotent share-accounting reconciliation (`total`, `pledged`, `reserved`, `lent`, `available`) across holdings and orders.
   - Replaced annualised `% p.a.` fees with `₹/share` fees and fixed monthly SLBS contract series (`SLBS-JAN27/FEB27/MAR27` with first-Tuesday reverse-leg dates `05 Jan / 02 Feb / 02 Mar 2027`) aligned with official NSE / NCL SLBS rules (lot size `1`, non-guaranteed recall timelines).
   - Fixed strict inline validation on `/slbm/lend/:symbol`, preserved selected series from `/slbm` estimator, fixed `F3` partial-match remainder actions, and implemented `F5` simulated recall settlement.
3. **10-Phase UI/UX & Typography Refinement:**
   - Separated typography roles (`IBM Plex Sans` for headings, prose, explanations, and buttons; `IBM Plex Mono` with `tabular-nums` for symbols, rupee figures, quantities, and tags).
   - Made Holdings opportunity banner filter-responsive, added explicit `Total / Available / Pledged / Reserved / Lent` badges, expanded gross vs. charges breakdown on Estimator & Review (`Not calculated in this prototype`), added `"Not reached"` states on Rejected/Cancelled timelines, cleared stale toasts on new orders, and made `Demo controls` visually subtle.
4. **Final Submission Package:**
   - Verified official NSE / NSE Clearing SLBS rules, refined North Star (`Monthly Unique Successful Lenders`) and 10-step funnel metrics with denominators, generated `REVIEWER_GUIDE.md`, `FINAL_QA_REPORT.md`, exported user flow diagram, and compiled `Nubra_SLBM_Submission_Final.docx`.
