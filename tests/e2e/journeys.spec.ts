import { test, expect, Page } from "@playwright/test";
import { VIEWPORTS, attachConsoleGuards } from "./helpers";

async function openLendTicketViaUI(page: Page, symbol = "RELIANCE") {
  // Navigate via SPA links so Zustand state (DemoControls) is preserved
  if (symbol === "RELIANCE") {
    await page.getByRole("link", { name: "Start lending" }).first().click({
      force: true,
    });
    // On mobile, Start lending is inside the mobile menu drawer
    if (!(await page.locator("#ticket-title").isVisible().catch(() => false))) {
      await page.goto("/holdings");
    }
  }
}

for (const vp of VIEWPORTS) {
  test.describe(`C1 Journeys (${vp.name} ${vp.width}x${vp.height})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("Happy path: Holdings -> Stock -> SLBM -> Ticket -> Review -> Place -> Pending -> Matched -> Active -> My Lending", async ({
      page,
    }) => {
      const consoleIssues = attachConsoleGuards(page);

      await page.goto("/holdings");
      await expect(page.getByRole("heading", { name: "Your holdings" })).toBeVisible();

      // Navigate to Stock page
      await page.getByRole("link", { name: "RELIANCE", exact: true }).click();
      await expect(page).toHaveURL(/\/stock\/reliance/i);
      await expect(page.getByRole("heading", { name: "RELIANCE" })).toBeVisible();

      // Click Explore SLBM
      await page.getByRole("link", { name: /Explore SLBM/i }).click();
      await expect(page).toHaveURL(/\/slbm\?stock=RELIANCE/);

      // Click Lend on RELIANCE
      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      await expect(page).toHaveURL(/\/slbm\/lend\/RELIANCE/);

      // Review
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await expect(page).toHaveURL(/\/slbm\/review/);

      // Consent gates Place button
      const placeBtn = page.getByRole("button", { name: /Place lending order/i });
      await expect(placeBtn).toBeDisabled();

      await page.getByRole("checkbox").click({ force: true });
      await expect(placeBtn).toBeEnabled();
      await placeBtn.click();

      // Order Status: Submitted -> Pending -> Matched -> Active
      await expect(page).toHaveURL(/\/slbm\/order\/SLBM-/);
      await expect(page.getByText(/Order is live in the SLBM book/i)).toBeVisible({
        timeout: 4000,
      });
      await expect(page.getByText(/actively earning/i)).toBeVisible({
        timeout: 8000,
      });

      // Go to My Lending and verify it appears
      await page.getByRole("link", { name: /Go to My Lending/i }).click();
      await expect(page).toHaveURL(/\/slbm\/my-lending/);
      await expect(page.getByRole("heading", { name: "My Lending" })).toBeVisible();
      await expect(page.getByText("RELIANCE", { exact: true }).first()).toBeVisible();

      expect(consoleIssues).toEqual([]);
    });

    test("F1 rejected + Adjust to 88 re-place succeeds", async ({ page }) => {
      const consoleIssues = attachConsoleGuards(page);

      await page.goto("/slbm");
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Force rejected \(F1\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      // Wait for F1 rejection
      await expect(page.getByText(/Order rejected \(F1\)/i)).toBeVisible({
        timeout: 4000,
      });
      const adjustBtn = page.getByRole("button", { name: /Adjust to 88 shares/i });
      await expect(adjustBtn).toBeVisible();

      // Switch scenario back to happy before re-placing
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Happy path/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await adjustBtn.click();
      await expect(page).toHaveURL(/\/slbm\/lend\/RELIANCE\?qty=88/);
      await expect(page.getByLabel("Quantity in shares")).toHaveValue("88");

      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/Order is live in the SLBM book/i)).toBeVisible({
        timeout: 4000,
      });

      expect(consoleIssues).toEqual([]);
    });

    test("F2 unmatched + lower-fee", async ({ page }) => {
      await page.goto("/slbm");
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Force unmatched \(F2\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/No borrower yet\. This is normal\./i)).toBeVisible({
        timeout: 8000,
      });

      await page.getByRole("button", { name: /Lower fee to/i }).click();
      await expect(page.getByText(/actively earning/i)).toBeVisible({
        timeout: 8000,
      });
    });

    test("F3 partial match + all three actions (Keep, Cancel remainder, Lower fee)", async ({
      page,
    }) => {
      // 1) Keep pending
      await page.goto("/slbm");
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Force partial match \(F3\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/Partially matched \(F3\)/i)).toBeVisible({
        timeout: 8000,
      });
      await page.getByRole("button", { name: "Keep pending" }).click();
      await expect(page.getByText(/MATCHED/)).toBeVisible();

      // 2) Cancel remainder (navigate via header SPA link)
      const menuBtn = page.getByRole("button", { name: /Menu/i });
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
      }
      await page.getByRole("link", { name: "SLBM", exact: true }).click();
      await page.getByRole("link", { name: /^Lend$/i }).nth(1).click();
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/Partially matched \(F3\)/i)).toBeVisible({
        timeout: 8000,
      });
      await page.getByRole("button", { name: "Cancel remainder" }).click();
      await expect(page.getByText(/actively earning/i)).toBeVisible();

      // 3) Lower fee for remainder
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
      }
      await page.getByRole("link", { name: "SLBM", exact: true }).click();
      await page.getByRole("link", { name: /^Lend$/i }).nth(2).click();
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/Partially matched \(F3\)/i)).toBeVisible({
        timeout: 8000,
      });
      await page.getByRole("button", { name: "Lower fee for remainder" }).click();
      await expect(page.getByText(/Fee lowered to/i)).toBeVisible();
    });

    test("F4 unavailable (CTA disabled + refresh), F5 recall modal, F6 empty state, F7 timeout", async ({
      page,
    }) => {
      // F4
      await page.goto("/slbm");
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByLabel(/F4: RELIANCE shares unavailable/i).check();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      await expect(page.getByText(/Shares unavailable \(F4\)/i)).toBeVisible();
      await expect(page.getByRole("button", { name: /Review lending order/i })).toBeDisabled();
      await page.getByRole("button", { name: /Refresh free quantity/i }).click();
      await expect(page.getByRole("button", { name: /Review lending order/i })).toBeEnabled();

      // F6
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByLabel(/F6: No eligible shares/i).check();
      await page.getByRole("button", { name: "Close Demo controls" }).click();
      await expect(page.getByText(/No eligible shares in your holdings right now/i)).toBeVisible();
      await page.getByRole("button", { name: /Restore sample holdings/i }).click();

      // F7 timeout auto-resolves without duplicate
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Force timeout \(F7\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();

      await expect(page.getByText(/We're checking if your order went through/i)).toBeVisible();
      await expect(page.getByText(/actively earning/i)).toBeVisible({ timeout: 8000 });

      // F5 recall modal (focus trap + Esc + confirm)
      await page.getByRole("link", { name: /Go to My Lending/i }).click();
      await page.getByRole("button", { name: "Request recall" }).first().click();
      const modal = page.getByRole("dialog");
      await expect(modal).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(modal).toBeHidden();

      await page.getByRole("button", { name: "Request recall" }).first().click();
      await page.getByRole("button", { name: "Confirm recall request" }).click();
      await expect(page.getByText(/Recall requested \(F5\)/i)).toBeVisible();
    });

    test("Double-click Place creates 1 order; ITC lot rounding & RELIANCE Max = 88; not-found states; Event log order", async ({
      page,
    }) => {
      // ITC lot rounding (150 -> 200 with message)
      await page.goto("/slbm/lend/ITC");
      const qtyInput = page.getByLabel("Quantity in shares");
      await qtyInput.fill("150");
      await qtyInput.blur();
      await expect(qtyInput).toHaveValue("200");
      await expect(page.getByText(/Adjusted from 150 to 200 shares/i)).toBeVisible();

      // RELIANCE Max = 88
      await page.goto("/slbm/lend/RELIANCE");
      await page.getByRole("button", { name: "Increase quantity" }).click();
      await page.getByRole("button", { name: "Max eligible" }).click();
      await expect(page.getByLabel("Quantity in shares")).toHaveValue("88");

      // Double-click Place -> exactly 1 order + no duplicate slbm_order_placed
      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      const placeBtn = page.getByRole("button", { name: /Place lending order/i });
      await placeBtn.dblclick();

      await expect(page).toHaveURL(/\/slbm\/order\/SLBM-/);
      await expect(page.getByText(/Order is live in the SLBM book/i)).toBeVisible({
        timeout: 4000,
      });

      // Check Event log
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Event log/i }).click();
      const logText = await page.getByRole("dialog").innerText();
      expect(logText).toContain("slbm_ticket_opened");
      expect(logText).toContain("slbm_consent_checked");
      expect(logText).toContain("slbm_order_placed");
      const placedMatches = logText.match(/slbm_order_placed/g) || [];
      expect(placedMatches.length).toBe(1);
      await page.getByRole("button", { name: "Close Demo controls" }).click();

      // Graceful redirect on missing order + friendly not-found state on unknown stock
      await page.goto("/slbm/order/bogus");
      await expect(page).toHaveURL(/\/slbm$/);
      await expect(page.getByText(/Session reset\. Start again\./i)).toBeVisible();

      await page.goto("/stock/xyz");
      await expect(page.getByRole("heading", { name: "Stock not found" })).toBeVisible();

      // Deep links & unknown path 404 check
      for (const route of [
        "/slbm",
        "/holdings",
        "/stock/reliance",
        "/slbm/lend/RELIANCE",
        "/slbm/review",
        "/slbm/my-lending",
      ]) {
        const res = await page.goto(route);
        expect(res?.status()).toBe(200);
        await expect(page.locator("#root")).not.toBeEmpty();
      }

      // Refresh on /slbm/lend/RELIANCE and /slbm/review with active draft
      await page.goto("/slbm/lend/RELIANCE");
      await page.reload();
      await expect(page.getByRole("button", { name: /Review lending order/i })).toBeVisible();
      await page.getByRole("button", { name: /Review lending order/i }).click();
      await expect(page).toHaveURL(/\/slbm\/review$/);
      await page.reload();
      await expect(page.getByRole("button", { name: /Place lending order/i })).toBeVisible();

      // Unknown path shows friendly not-found page
      await page.goto("/this-route-does-not-exist");
      await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
    });
  });
}

void openLendTicketViaUI;
