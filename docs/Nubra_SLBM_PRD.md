# PRD: SLBM Page & First Lending Order Journey

**Product:** Nubra · **Case:** PM Intern Take-Home, Journey 03 (SLBM page & order journey)
**Author:** _[Your name]_ · **Status:** Draft v1 · **Date:** 6 Dec 2026

> **Note on assumptions.** SLBM rules (tenures, fee quoting, corporate-action treatment, tax) are written here from general understanding and flagged `[VERIFY]` where Nubra's compliance/ops team must confirm before build. The case says domain knowledge isn't evaluated, so the focus is on framing, journey and measurement.

---

## 1. One-Pager

### 1.1 Problem statement (my take)
Long-term investors hold shares for years while those shares sit idle. SLBM (Securities Lending and Borrowing Mechanism) lets them lend shares through the exchange and earn a fee. The product problem is **not** "build an order form". It is a **trust and comprehension gap**:

1. **Awareness:** most holders have never heard of lending their shares.
2. **Trust:** "I'm giving my shares to a stranger" is the instinctive reaction. Fear of losing the shares, dividends, or ownership blocks the first order.
3. **Comprehension:** unfamiliar terms (lender, borrower, tenure, lending fee, recall, collateral, series) arrive all at once.

So the job of the page is to **convert a sceptical holder into a first-time lender**, by answering "Is it safe? What do I earn? What do I give up? Can I get out?" in that order, before showing any form.

### 1.2 Who the user is and where they get stuck
**Primary user: the "buy-and-hold" investor.** Holds 5+ stocks in demat for 1+ year, trades rarely, is moderately financially literate, and likes the idea of passive income (FD/dividend mindset).

| Stage | Where they get stuck | Why |
|---|---|---|
| Discover | Never see SLBM | Buried in menus; no link to their holdings |
| Evaluate | "Is this safe?" | No plain-language explanation of who guarantees the loan |
| Evaluate | "How much will I really earn?" | Fee shown in jargon/units; no rupee example on *their* shares |
| Evaluate | "What do I lose?" | Voting rights, dividend treatment, ability to sell are unclear |
| Order | Lot size / eligibility confusion | Not every holding is eligible; quantity must fit lot sizes `[VERIFY]` |
| Order | Fee and tenure choice paralysis | Two unfamiliar inputs with no defaults |
| Post-order | Order doesn't match, silence | Lend orders only earn if a borrower matches; users assume it failed |

### 1.3 Why Nubra should solve it
- **Differentiation:** SLBM is rarely surfaced well by retail brokers. A trustworthy, simple flow is a clear wedge, especially for Nubra's positioning around advanced products.
- **Revenue and retention:** lenders keep shares held with Nubra (stickier AUM), and Nubra can earn brokerage/service fee on lending orders `[VERIFY pricing]`.
- **Low cannibalisation:** it monetises holdings users already have, instead of asking them to trade more.
- **Trust halo:** a platform that explains a complex product honestly earns credibility for its other products.

### 1.4 In scope (v1)
- SLBM discovery: entry points from holdings, stock page and a dedicated SLBM tab
- SLBM landing page: how it works, safety, "what you earn / what you give up"
- Eligibility detection from the user's holdings (which shares can be lent)
- **Earnings estimator** on the user's own shares
- Lend order flow: select stock → quantity → tenure → fee → review → place
- Order states: pending, matched, partially matched, expired/unmatched, rejected
- Failure and edge-state handling (see §3.3)
- Post-order management: view active lends, see earnings, recall request
- Analytics instrumentation

### 1.5 Out of scope (v1)
- Borrower-side flow (short covering / borrowing shares)
- Auto-lend / "lend all eligible holdings" automation (candidate for v2)
- Advanced order-book analytics, fee-curve charts
- Tax reports and ITR integration (v1 shows static tax note only)
- Lending of F&O-only or non-demat assets; pledged-share lending
- Native iOS/Android builds beyond the responsive prototype

### 1.5 Solution space considered

| Option | Description | Verdict |
|---|---|---|
| A. Thin order form | Add an SLBM order ticket and nothing else | ❌ Fails the real problem: trust and comprehension |
| B. Education-only page | Explainer content with a "learn more" link | ❌ No conversion path; informs but doesn't activate |
| **C. Holdings-led guided journey** ✅ | Start from *the user's own shares*, show personalised earnings, address fears inline, then a 3-input order with smart defaults | **Chosen** |
| D. One-tap "Lend all" auto-lend | Opt-in once, system lends eligible shares at market fee | ⏳ Strong v2 once trust and ops are proven; too high-risk for first-time users |
| E. Gamified / social proof | "X investors earned ₹Y" banners | Used lightly as proof points only, not the core |

**Why C:** it attacks the biggest drop-off (trust and "what's in it for me") with the user's own numbers, and keeps the order step minimal.

---

## 2. Product Requirements

### 2.1 Goals
1. Increase the share of eligible holders who place a first lend order.
2. Make a first-time lender able to explain, in one sentence, what they earn and what they give up.
3. Ensure no user is ever left without a clear status or next step after placing an order.

### 2.2 Non-goals
Maximising lending volume at the cost of informed consent. Hiding trade-offs (e.g. voting rights) to lift conversion.

### 2.3 Key principles
- **Show their money, not our jargon.** Every concept appears with a ₹ example on the user's own holdings.
- **Risks before the CTA, not in fine print.**
- **Three decisions maximum** in the order step: *which shares, how long, what fee*, each with a recommended default.
- **Never silent.** Every order has a visible state, reason, and next action.

### 2.4 Functional requirements

**FR1. Entry points**
- Holdings page: "Earn on idle shares" chip on eligible stocks
- Stock page: banner "You hold 100 shares. Lend them and earn ~₹X" (only if eligible and held)
- Home / Explore: "SLBM" card
- All routes land on SLBM page, pre-filtered to the user's eligible holdings.

**FR2. SLBM landing page**
Sections, in order:
1. **Hero:** "Earn a fee on shares you already hold" + personalised "Your eligible shares could earn about ₹X over Y months" (range, labelled estimate)
2. **How it works in 3 steps:** You lend → Borrower pays a fee → Shares return to you
3. **Is it safe?:** exchange/clearing-corporation backed settlement, collateral from borrower, shares remain yours `[VERIFY wording with compliance]`
4. **What you earn / what you give up:** side-by-side card (fee income; vs. voting rights, ability to sell while on loan, dividend/corporate-action handling `[VERIFY]`)
5. **Your eligible shares:** list with per-stock estimate, "Lend" CTA
6. **FAQs:** recall, tax, what if no borrower matches, who is the borrower
7. **Disclosures / risk statement** (collapsed, always accessible)

**FR3. Lend order ticket** (bottom sheet / page)
- **Stock & quantity:** prefilled from entry; quantity in lots with a "Max eligible" shortcut; live check against free (unpledged, unblocked) holdings
- **Tenure:** presets (e.g. 1 / 2 / 3 months, default = recommended) mapped to available series/expiries `[VERIFY]`
- **Fee:** "Market-based (recommended)" default, with "Set my own" advanced toggle; shows the fee as annualised % **and** estimated ₹ for the tenure
- **Live summary card:** shares locked, expected earnings range, lock-in end date, what you can't do meanwhile (sell, pledge)
- **Consent checkbox** (plain-language acknowledgement of key trade-offs), required
- **CTA:** "Place lending order"

**FR4. Order lifecycle & statuses**
`Submitted → Pending (awaiting borrower) → Matched / Partially matched → Active → Returned/Closed`
Alternative paths: `Rejected`, `Expired unmatched`, `Cancelled by user`, `Recalled`.

**FR5. Post-order management ("My Lending")**
- Active lends: stock, qty, fee rate, earned-to-date, return date
- Pending orders with "Modify fee" and "Cancel"
- Closed lends with total earned
- Recall request with clear impact explanation `[VERIFY recall rules and timelines]`

**FR6. Notifications**
Order matched, partial match, order about to expire unmatched, lend maturing, shares returned, fee credited, recall confirmed.

---

## 3. Design & Workflow

### 3.1 User flow (entry → confirmation)

```mermaid
flowchart TD
    A[Entry: Holdings chip / Stock page banner / Explore card] --> B[SLBM landing page]
    B --> C{Has eligible shares?}
    C -- No --> C1[Empty state: why not + what makes a share eligible + browse stocks]
    C -- Yes --> D[Personalised earnings estimate + safety + trade-offs]
    D --> E[Select eligible stock]
    E --> F[Order ticket: qty, tenure, fee]
    F --> G{Validation}
    G -- Insufficient free shares / pledged --> G1[Edge: Shares unavailable]
    G -- Not in lot multiple --> G2[Inline fix: round to nearest lot]
    G -- OK --> H[Review + consent]
    H --> I[Place order]
    I --> J{Exchange / DP response}
    J -- Rejected --> J1[Failure: Order rejected, reason + fix]
    J -- Accepted --> K[Pending: awaiting borrower]
    K --> L{Match within window?}
    L -- Yes --> M[Matched: shares locked, earnings clock starts]
    L -- Partial --> M2[Partially matched: choose keep or cancel rest]
    L -- No --> L1[Edge: Expired unmatched, suggest lowering fee / extend]
    M --> N[Active lend in My Lending]
    N --> O[Maturity: shares returned + fee credited]
    N --> P[Recall request, if user needs shares back]
```

### 3.2 Key screens (happy path)

| # | Screen | Purpose | Key elements |
|---|---|---|---|
| 1 | **Entry chip / banner** | Trigger curiosity from existing context | "Your 100 RELIANCE shares could earn ~₹X" |
| 2 | **SLBM landing** | Build understanding and trust | Personalised hero, 3-step explainer, safety, earn-vs-give-up, eligible list |
| 3 | **Order ticket** | Minimum decisions | Qty, tenure, fee (all defaulted), live earnings and lock-in summary |
| 4 | **Review + consent** | Informed confirmation | Plain-language summary, trade-off checkbox, charges |
| 5 | **Order status (Pending)** | Remove post-order anxiety | Timeline, "what happens next", expected match window, edit/cancel |
| 6 | **Matched / Active lend** | Reward and reinforce | Earned-to-date, return date, recall option |
| 7 | **My Lending** | Ongoing management | Active, pending, closed tabs |

**Copy style example (safety card):**
> *Your shares stay yours. The exchange's clearing corporation guarantees the trade and the borrower posts collateral. You earn a fee; you can't sell these shares until they return.* `[VERIFY]`

### 3.3 Failure and edge states

| # | State | Trigger | What the user sees | Recovery path |
|---|---|---|---|---|
| F1 | **Order rejected** | DP/exchange rejection (insufficient free quantity, share not eligible for the series, invalid lot) | Red banner with plain reason ("12 of your 100 shares are pledged") | One-tap "Adjust to 88 shares"; link to unpledge; support |
| F2 | **Expired / unmatched order** | No borrower matched within window | "No borrower yet. This is normal; demand varies." | Suggested lower fee with updated earnings; extend order; set alert; cancel |
| F3 | **Partial match** | Only part of quantity lent | "60 of 100 shares matched. 40 pending." | Keep pending, cancel remainder, or lower fee for remainder |
| F4 | **Shares unavailable at order time** | Shares sold/pledged/blocked between estimate and order | Inline warning; CTA disabled | Auto-refresh free quantity; link to holdings |
| F5 | **Early recall / user needs shares** | User wants to sell while on loan | Explains lock-in; recall request shows expected return timeline and any impact | Submit recall; track status in My Lending |
| F6 | **No eligible shares** | Holdings not eligible | Empty state explaining eligibility | Show examples of eligible stocks; "notify me" |
| F7 | **Session/network failure on place** | Timeout after submit | "We're checking if your order went through" (no duplicate submit) | Auto-poll status; idempotent order key; push notification |

> The prototype must demonstrate at least **F1 (rejected)** and **F2 (expired/unmatched)**; F3 is a stretch.

### 3.4 Design decisions and reasoning
- **Personalised numbers first.** A generic "earn up to X%" feels like marketing; "₹2,140 on your 100 shares" feels like arithmetic.
- **Show downsides next to upsides.** Counter-intuitive, but raises trust and cuts regret-driven recalls and support load.
- **Defaults over choices.** 90% of first-time users should accept the defaults; "advanced" is one tap away.
- **Unmatched ≠ failure.** Frame as a market state with a clear next action, not an error.

---

## 4. Metrics

### 4.1 North-star metric
**Monthly Active Lenders (MAL):** unique users with ≥1 *matched* lending order active or settled in the month.
*Why:* it captures real activation (trust overcome *and* a borrower matched), reflects repeatable value (fee earned), and can't be inflated by clicks or unmatched orders.
*Review:* weekly trend, monthly target.
*Act if:* MAL growth < 5% week-on-week for 3 consecutive weeks, or MAL declines two weeks in a row → run funnel diagnostic.

### 4.2 Funnel (step-by-step)

| Step | Metric | Definition | Review | Act when |
|---|---|---|---|---|
| 1 | **Reach** | % of eligible holders who see an SLBM entry point | Weekly | < 40%: improve placement |
| 2 | **Landing view** | Entry → SLBM page click-through rate | Weekly | < 8% |
| 3 | **Engagement** | % landing visitors who scroll past "safety" and "give-up" cards or open estimator | Weekly | < 50% |
| 4 | **Intent** | % landing visitors who tap "Lend" on a stock | Weekly | < 15% |
| 5 | **Ticket completion** | Order ticket opened → review screen | Weekly | < 60%: simplify inputs |
| 6 | **Order placed** | Review → order placed | Weekly | < 80% (consent/charges friction) |
| 7 | **Order accepted** | Placed → accepted (not rejected) | Daily | < 95%: validation gaps |
| 8 | **Match rate** | Accepted orders matched (fully/partly) within window | Daily | < 60%: fee defaults too high |
| 9 | **Repeat** | % lenders placing a 2nd lend within 60 days | Monthly | < 30% |

### 4.3 Guardrails (must not break)

| Guardrail | Metric | Threshold | Review | Action |
|---|---|---|---|---|
| **G1: Informed consent / regret** | Early recall requests within 7 days of matching + SLBM-related complaints/support tickets per 1,000 lenders | Recall-in-7-days < 5%; tickets < 10 per 1,000 | Weekly | Breach → pause promotional entry points, review copy/safety messaging |
| **G2: Order integrity** | Order rejection rate and "status unknown" incidents (placed but no state shown) | Rejection < 5%; unknown-state incidents = 0 | Daily | Breach → engineering escalation; block new traffic if unknown-state > 0.1% |

*(Optional watch metric: median time to first status update after placing an order.)*

### 4.4 Instrumentation (events)
`slbm_entry_viewed`, `slbm_entry_clicked`, `slbm_landing_viewed`, `slbm_safety_expanded`, `slbm_estimator_used`, `slbm_lend_tapped`, `slbm_ticket_opened`, `slbm_ticket_field_changed`, `slbm_consent_checked`, `slbm_order_placed`, `slbm_order_rejected{reason}`, `slbm_order_matched`, `slbm_order_expired`, `slbm_recall_requested`.

---

## 5. Prototype

### 5.1 Brief
A clickable web prototype (Lovable / Bolt / Figma) covering: Holdings → SLBM landing → Order ticket → Review → Pending → Matched, plus failure toggles for **rejected order (F1)** and **expired/unmatched (F2)**. Mocked data, no backend.

### 5.2 AI prompt (paste into Lovable / Bolt)

```text
Build a mobile-first, clickable prototype (React + Tailwind) for "Nubra", an Indian
broking app, for the journey "SLBM: lend shares and earn a fee". Mock data only.

Screens and flow:
1. Holdings screen listing 5 stocks (RELIANCE 100 qty, TCS 50, INFY 120, HDFCBANK 80,
   ITC 500). Eligible stocks show a small "Earn on idle shares" chip.
2. SLBM landing page: hero with personalised copy "Your eligible shares could earn
   about ₹X over 3 months" (estimate range), a 3-step "How it works" (You lend ->
   Borrower pays a fee -> Shares return to you), an "Is it safe?" card (exchange
   clearing corporation guarantees settlement, borrower posts collateral, shares stay
   yours), a two-column "What you earn / What you give up" card (fee income vs. cannot
   sell while on loan, voting rights, corporate-action treatment), list of eligible
   stocks with per-stock estimate and a Lend button, and FAQs.
3. Order ticket (bottom sheet): quantity (stepper in lots, "Max" button), tenure
   presets (1, 2, 3 months; default recommended), fee ("Market-based (recommended)"
   with "Set my own" toggle), live summary card (shares locked, estimated earnings
   in ₹, lock-in end date, "you can't sell these meanwhile").
4. Review screen with a required plain-language consent checkbox and a "Place
   lending order" button.
5. Order status timeline screen: Submitted -> Pending (awaiting borrower) -> Matched
   -> Active, with "Modify fee" and "Cancel" on pending orders.
6. "My Lending" screen with Active / Pending / Closed tabs, earned-to-date, return
   date, and a "Request recall" action.

Failure states (add a small hidden "Demo controls" menu to trigger them):
- F1 Order rejected: red banner "12 of your 100 shares are pledged" with a one-tap
  "Adjust to 88 shares" fix that re-opens the ticket prefilled.
- F2 Expired/unmatched: neutral state "No borrower yet. This is normal." with
  "Lower fee to 1.4% (est. ₹X)" and "Set alert" actions.
- Optional F3 Partial match: "60 of 100 matched" with keep / cancel remainder.

Design: clean, trust-first, dark-blue accent, plenty of whitespace, plain language,
no jargon without a rupee example. Include a banner on the stock page for RELIANCE
leading into the SLBM landing page. Make everything navigable by click.
```

### 5.3 Prototype link
_[Paste Lovable / Bolt / Figma link here. Ensure access is set to "anyone with the link can view" and add the prompts used.]_

---

## 6. Risks & open questions

| # | Item | Owner |
|---|---|---|
| 1 | Confirm SLBM lot sizes, tenure/series structure, and how fee is quoted and settled `[VERIFY]` | Ops / Exchange liaison |
| 2 | Confirm dividend, voting and corporate-action treatment for lent shares so copy is accurate `[VERIFY]` | Compliance |
| 3 | Confirm recall rules and timelines `[VERIFY]` | Ops |
| 4 | Tax treatment of lending income (static note only in v1) `[VERIFY with tax advisor]` | Compliance / Finance |
| 5 | Charges and revenue model for lending orders `[VERIFY]` | Business |
| 6 | Regulatory review of risk disclosures and any "earnings estimate" language (avoid implying guaranteed returns) | Compliance |
| 7 | Estimator accuracy: stale fee data could mislead; show ranges, timestamp, and "not guaranteed" | Product / Data |
| 8 | Liquidity: low borrower demand for some stocks leads to unmatched orders; only surface high-demand stocks prominently | Product / Data |

## 7. Rollout plan
1. **Internal dogfood** (ops + employees) to validate order states end-to-end
2. **Beta:** 5% of eligible long-term holders; monitor G1 and G2 daily
3. **GA** with entry points on holdings + stock page
4. **v2 candidates:** auto-lend, fee alerts, earnings dashboard, tax statement

---

## Appendix: Sample earnings estimator logic (illustrative)
`Estimated earnings = quantity × current price × annualised fee % × (tenure days / 365)`
Shown as a range (low–high fee band), labelled "estimate, not guaranteed", with timestamp of fee data.
