# Reviewer Guide — Nubra SLBM Prototype

**Live Prototype:** https://nubra-five.vercel.app/ *(no login required)*  
**Source Code:** https://github.com/gourav05052004/Nubra

> **Note on Simulation:** This prototype uses mock portfolio data and simulated exchange/clearing transitions. It does not connect to a live broker, exchange (NSE SLBS), or depository (CDSL/NSDL). All rupee estimates, fee bands, and settlement dates are illustrative.

---

## 1. Quickest Path: The Happy Path (~2 Minutes)

1. **Open [Home](https://nubra-five.vercel.app/):** See the portfolio gross fee snapshot, the 5-step guided journey (`01`–`05`), and the 4 trust questions answered upfront.
2. **Go to `/holdings`:** Click **`Start from Holdings`**.
   - Notice `RELIANCE` shows `Total: 100`, `Available: 88`, `Pledged: 12` (orange pill), while `TCS` is marked `Ineligible` (tap `Not eligible` to see why).
   - Try the **`Not eligible (1)`** filter chip to confirm the opportunity banner accurately clarifies that the estimate applies to your *eligible* holdings, not the filtered ineligible stock.
3. **Click `Earn on idle shares` on `RELIANCE` → `/slbm`:**
   - Explore **`Is it safe?`** (3 clearing/custody layers), **`What you earn` vs `What you give up`** (equal visual weight), and the **Personalised Estimator** (select `RELIANCE` and a contract series).
4. **Click `Lend RELIANCE now` → `/slbm/lend/RELIANCE`:**
   - Configure the **3 decisions**: Quantity (default `88` available shares, lot size `1`), Contract Series (`SLBS-JAN27 / FEB27 / MAR27` with reverse-leg date), and Lending Fee (`₹/share`, Market-based or Custom).
   - Try typing an invalid quantity (e.g. `0` or `95`) or invalid fee to verify inline validation disables **`Review lending order`**.
5. **Click `Review lending order` → `/slbm/review`:**
   - Inspect the receipt ledger (`Est. gross lending fee`, `Platform charges: Not calculated in this prototype`, `Exchange / clearing charges: Not calculated in this prototype`).
   - Notice the CTA reads **`Please acknowledge the lending risks to continue`** until you check the plain-language consent box.
6. **Check consent & click `Place lending order` → `/slbm/order/:id`:**
   - Watch the simulated exchange timeline advance: `Submitted` → `Pending` (with live borrower search & `Modify fee` / `Cancel` options) → `Matched` → `Active Lending`.
7. **Click `Go to My Lending` → `/slbm/my-lending`:**
   - Switch between **`Active`**, **`Pending`**, and **`Closed`** tabs.
   - Click **`Request early recall`** on an active lend, confirm the reason, and click **`Simulate recall settlement`** on the order page to watch shares return to your available balance in `/holdings` and unlock **`Lend again`** on `Closed` orders.

---

## 2. Testing Failure & Edge States (`Demo controls`)

Click **`Demo controls`** in the bottom-right corner on any screen:

| Scenario | How to Trigger | What to Observe |
|---|---|---|
| **F1: Order Rejected (Pledged Shares)** | Select **`Force rejected (F1)`** in Demo controls, then open `RELIANCE` (`100` requested when `12` are pledged / `88` available) and place the order. | Red rejection banner explaining `"12 of your 100 shares are pledged"`, confirmation that no shares were locked, `Not reached` timeline stages, and a one-tap **`Adjust to 88 shares`** recovery CTA. |
| **F2: Unmatched / Expired** | Select **`Force unmatched (F2)`** and place an order. | Amber/neutral framing (`"No borrower yet. This is normal."`), reserved shares released, plus **`Lower fee to ₹X/sh`** (which triggers a fresh matching attempt), **`Set alert`**, and **`Cancel`**. |
| **F3: Partial Match** | Select **`Force partial match (F3)`** and place an order. | Two-segment progress bar (`60% matched`, `40% pending`) with **`Keep pending`**, **`Cancel remainder`**, and **`Lower fee for remainder`**. |
| **F4: Shares Unavailable** | Toggle **`F4: Shares unavailable`** in Demo controls while on `/slbm/lend/RELIANCE`. | Inline warning banner, disabled CTA, and **`Refresh free quantity`** recovery action. |
| **F5: Early Recall** | From **`/slbm/my-lending`**, click **`Request recall`** on an active lend and confirm the recall reason. | Displays the **`Recall processing (F5)`** banner while preserving elapsed lending progress, clarifies exchange recall timelines (not instant), and offers **`Simulate recall settlement`** to transition to `Closed` and unlock **`Lend again`**. |
| **F6: No Eligible Shares** | Toggle **`F6: No eligible shares`** in Demo controls and visit `/slbm`. | Stock-specific estimates and lending CTAs are hidden across the entire landing page in favour of a consistent empty state. |
| **F7: Network Timeout** | Select **`Force timeout (F7)`** and place an order. | Shows `"We're checking if your order went through"` using the idempotent order key — preventing duplicate submissions — and auto-resolves. |
| **Event Log** | Open the **`Event log`** tab inside Demo controls. | Live stream of all funnel & guardrail telemetry events (`slbm_entry_viewed` through `slbm_recall_requested`). |
