# Nubra SLBM — Page & First Lending Order Journey

> **Product Management Intern Take-Home Assignment**  
> **Core Thesis:** *"This is not an order-form problem. It is a trust and comprehension gap."*

[![Live Prototype](https://img.shields.io/badge/Live_Prototype-nubra--five.vercel.app-507DBC?style=for-the-badge)](https://nubra-five.vercel.app/)
[![Playwright E2E](https://img.shields.io/badge/Playwright_E2E-15%2F15_Passing-14532D?style=for-the-badge)](tests/e2e/journeys.spec.ts)
[![Accessibility](https://img.shields.io/badge/WCAG_2_AA-axe--core_0_Violations-04080F?style=for-the-badge)](tests/e2e/audit.spec.ts)

---

## Quick Links for Reviewers

| Resource | Purpose | Link |
|---|---|---|
| **Live Interactive Prototype** | Public deployment (no login required, desktop & mobile) | [https://nubra-five.vercel.app/](https://nubra-five.vercel.app/) |
| **Final Case-Study Submission** | Complete 4-artifact PM submission + AI prompts appendix | [Nubra_SLBM_Submission_Final.docx](Nubra_SLBM_Submission_Final.docx) |
| **2-Minute Reviewer Guide** | Step-by-step happy path, `F5` Early Recall & `F1`–`F7` walkthrough | [REVIEWER_GUIDE.md](REVIEWER_GUIDE.md) |
| **Final QA & Domain Report** | Bugs fixed, NSE/NCL SLBS verification, test results & compliance items | [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) |
| **AI Prompts Log** | Verbatim build, design, audit & refinement prompts | [PROMPTS.md](PROMPTS.md) |

---

## 1. Product Thesis & Why This Exists

Long-term buy-and-hold investors keep equity shares in their demat accounts for years while those shares sit idle. India's **Securities Lending and Borrowing Mechanism (SLBM / SLBS)** allows shareholders to earn a `₹/share` lending fee on idle shares, yet retail participation stays low when brokers present SLBM like an institutional derivatives terminal.

Instead of opening with a dense order form, this prototype starts from the user's **existing holdings** and answers four trust questions in order before asking for a commitment:

1. **Is it safe?** — Exchange clearing corporation (`NSCCL / NCL`) acts as central counterparty and collects borrower collateral under clearing rules.
2. **What do I earn?** — Concrete `₹/share` and illustrative rupee ranges on the user's actual unpledged holdings (never abstract annualised `% p.a.` promises).
3. **What do I give up?** — Side-by-side at equal visual weight: shares cannot be sold or margin-pledged while lent, voting rights pause, and corporate actions follow exchange rules.
4. **Can I get out?** — Early recall is available from **My Lending** under exchange/clearing rules (clearly framed as *not instant*).

### Solution Choice
- **Chosen:** **Holdings-led guided journey** — surfaces personalised rupee potential on owned shares, resolves trust and trade-offs upfront, and limits order entry to **three defaulted decisions** (Quantity, Monthly Series, Lending Fee).
- **Deferred to v2:** One-tap auto-lending (too risky before manual trust and compliance/operations workflows are proven).

---

## 2. End-to-End User Flow & Visual Preview

![SLBM User Journey Flow Diagram](docs/screens/flow-diagram.png)

<details>
<summary><strong>Preview Key Prototype Screens (Captured at 1440×900)</strong></summary>

| Home Hub (`/`) | Holdings Discovery (`/holdings`) |
|---|---|
| ![Home](docs/screens/desktop-home.png) | ![Holdings](docs/screens/desktop-holdings.png) |

| SLBM Hero & Estimator (`/slbm`) | 3-Decision Order Ticket (`/slbm/lend/RELIANCE`) |
|---|---|
| ![SLBM Hero](docs/screens/desktop-slbm-hero.png) | ![Order Ticket](docs/screens/desktop-order-ticket.png) |

| Review & Consent (`/slbm/review`) | Failure Recovery F1: Pledged Shares |
|---|---|
| ![Review](docs/screens/desktop-review.png) | ![F1 Rejected](docs/screens/desktop-f1-rejected.png) |

</details>

---

## 3. Financial & NSE SLBS Accuracy

Aligned with official **NSE India** (`nseindia.com`) and **NSE Clearing Limited** (`nseclearing.in`) SLBS specifications:

| Domain Parameter | Official NSE / NCL Rule | Prototype Implementation |
|---|---|---|
| **Fee Quotation** | Quoted in `₹ per share` (price-time priority matching) | All screens quote `₹/share`; removed annualised `% p.a.` estimates |
| **Permitted Lot Size** | `1` share | Lot size `1` across all eligible stocks |
| **Monthly Contract Series** | 12 monthly series (`01`–`12`), reverse-leg on **1st Tuesday** of expiry month (subject to settlement calendar) | Fixed 2027 series: `SLBS-JAN27` (`05 Jan 2027`), `SLBS-FEB27` (`02 Feb 2027`), `SLBS-MAR27` (`02 Mar 2027`). `R3` (`T+3`) and full `01`–`12` series are outside simulated v1 scope |
| **Trading Hours** | `9:00 AM – 5:00 PM IST` (SLBS segment) | Documented in specs & QA report |
| **Charges Transparency** | Brokerage, exchange, clearing, DP & GST apply | Gross fee clearly separated from `Not calculated in this prototype` / `Subject to confirmation` charges (never shown as `₹0`) |
| **Early Recall** | Early Recall order placed on SLBS terminal; 1st leg settles `T+1` (not instant) | Simulated recall flow (`F5`) preserving elapsed progress; no guaranteed `T+2` promise |
| **Corporate Actions** | Cash dividends passed through via NCL; bonus/merger actions trigger mandatory foreclosure with pro-rata fee refund | Explicitly distinguished in the *What you earn / What you give up* cards |

---

## 4. Application Route Map

| Route | Screen | Key Capabilities |
|---|---|---|
| `/` | **Home Hub** | Portfolio gross fee snapshot, 5-step guided journey (`01` highlighted), 4 trust questions, and 3-stock preview. |
| `/holdings` | **Holdings** | Context-aware opportunity banner (responsive to `Not eligible` filter), consistent simulated `Total / Available / Pledged / Reserved / Lent` badges, sparklines, and idle-days bars. |
| `/stock/:symbol` | **Stock Detail** | 12-week price chart, holding breakdown, and contextual SLBM entry prompt for eligible stocks. |
| `/slbm` | **SLBM Landing** | Live cycling ticket preview, 6-node clearing chain, personalised `₹/share` estimator, `Is it safe?`, equal-weight `Earn vs Give Up`, 3 monthly series cards, 6 FAQs, and `F6` empty state. |
| `/slbm/lend/:symbol` | **Order Ticket** | 3 decisions (Quantity, Monthly Series, Market/Custom `₹/share` fee) with strict inline validation, fee-vs-market gauge, and reverse-leg lock-in bar. |
| `/slbm/review` | **Review & Consent** | Receipt ledger slip, explicit unconfirmed charges disclosure, idempotency key, and consent-gated CTA (`"Please acknowledge the lending risks to continue"`). |
| `/slbm/order/:id` | **Order Status** | Square-node vertical timeline (`Submitted → Pending → Matched & Settling → Active Lending`), `Not reached` indicators on rejected/cancelled steps, inline `Modify fee`, and `F1`–`F3`/`F5`/`F7` recovery. |
| `/slbm/my-lending` | **My Lending** | `Active` / `Pending` / `Closed` tabs, accrued gross earnings, `Request recall` (`F5`), and `Lend again` on closed orders. |

---

## 5. Failure & Edge-State Coverage (`Demo controls`)

Click **`Demo controls`** (bottom-right on any screen) to deterministically test all failure states and inspect the live funnel `Event log`:

| State | Trigger | Behaviour & Deterministic Recovery |
|---|---|---|
| **F1. Rejected** | `RELIANCE`: `100` requested when `12` of `100` shares are pledged (`88` available) | Red banner (`"12 of your 100 shares are pledged"`), no shares locked, unreached steps marked `Not reached`, and 1-tap **`Adjust to 88 shares`**. |
| **F2. Unmatched** | No borrower matches in window | Amber/neutral state (`"No borrower yet. This is normal."`), reserved shares released, **`Lower ₹/sh fee`** retry, **`Set alert`**, or **`Cancel`**. |
| **F3. Partial Match** | `60%` matched, `40%` pending | Two-segment progress bar; **`Keep pending`**, **`Cancel remainder`**, or **`Lower fee for remainder`**. |
| **F4. Unavailable** | `0` free shares left before submit | Inline warning, disabled CTA, and **`Refresh free quantity`**. |
| **F5. Early Recall** | User requests recall from **My Lending** | Preserves elapsed progress, clarifies non-instant clearing rules, and offers **`Simulate recall settlement`** → `Closed` → **`Lend again`**. |
| **F6. Empty State** | `0` eligible shares in portfolio | Hides all stock-specific estimates/CTAs across `/slbm` in favour of a unified empty state. |
| **F7. Timeout** | Connection drops after `Place lending order` | `"We're checking if your order went through"` using an idempotency key to prevent duplicate orders. |

---

## 6. Metrics & Business Impact Framework

- **North Star Metric:** **Monthly Unique Successful Lenders** — unique users whose **first-leg securities settlement is completed** during the calendar month (tracked separately for **first-time** and **repeat** lenders; strictly distinguishing *Submitted*, *Matched*, *First-leg settled*, *Active*, and *Reverse-leg settled*).
- **10-Step Conversion Funnel:** Tracks `Eligible holdings discovered → SLBM landing opened → Safety/earnings explored → Estimator used → Ticket opened → Reviewed → Submitted → Matched → First-leg settled → Repeat lending (60d)` with explicit denominators and initial-hypothesis thresholds.
- **Guardrails:**
  - **G1 (Informed Consent & Understanding):** Uses 7-day early recall patterns as a *diagnostic metric* (separating valid liquidity needs from comprehension gaps) alongside complaints per 1,000 lenders.
  - **G2 (Order Integrity & Financial Correctness):** Tracks stale-balance rejections, unresolved timeout incidents, and share-accounting reconciliation mismatches.

---

## 7. Tech Stack, Testing & Local Setup

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS (`Neubrutalist Cool Ledger` 5-color tokens, `0px` border radius), Framer Motion, Lucide React
- **State:** Zustand + pure order state machine (`src/state/orderMachine.ts`), idempotent `reconcileHoldingsWithOrders()` share accounting, `sessionStorage` persistence
- **Typography:** Self-hosted `@fontsource/ibm-plex-sans` (prose, headings, buttons, disclosures) & `@fontsource/ibm-plex-mono` (`tabular-nums` for figures, symbols, dates, tags)
- **Verification:** ESLint, custom hardcoded-estimate unit guard (`tests/unit/noHardcodedEstimates.mjs`), and Playwright E2E + `axe-core` + WCAG 2 AA contrast suite across `1440×900` and `390×844`

```bash
# Install dependencies & run local dev server
npm install
npm run dev

# Verification suite
npm run test:unit   # Scans 26 UI files for hardcoded ₹ estimates & placeholders
npm run lint        # ESLint
npm run build       # TypeScript check + Vite production bundle
npm run test:e2e    # 15 Playwright E2E tests (desktop & mobile) + axe-core + screenshots
```

---

## 8. Disclaimer & Compliance Scope

This is an **interactive product prototype using mock portfolio data and simulated exchange/depository state transitions**. It does not connect to NSE SLBS, NSE Clearing (NCL), CDSL, NSDL, or any live broker OMS. All rupee estimates, fee bands, and settlement dates are illustrative; exact Nubra brokerage, statutory charges, GST, recall cut-off windows, and legal risk disclosures require compliance and operations confirmation prior to production launch.
