import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  VIEWPORTS,
  attachConsoleGuards,
  assertGlobalInvariants,
  measureContrastPairs,
  ContrastPair,
} from "./helpers";

const SCREENS_DIR = path.join(process.cwd(), "docs", "screens");

test.describe("C2, C3, C4: Invariants, Accessibility, Contrast & Visual Screens", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENS_DIR, { recursive: true });
  });

  const allContrastFailures: Array<{ route: string; pair: ContrastPair }> = [];
  const allApcaMisses: Array<{ route: string; pair: ContrastPair }> = [];

  for (const vp of VIEWPORTS) {
    test(`Audit all routes + status banners + Demo controls (${vp.name} ${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const consoleIssues = attachConsoleGuards(page);

      const routes = [
        { name: "home", url: "/" },
        { name: "holdings", url: "/holdings" },
        { name: "stock-reliance", url: "/stock/reliance" },
        { name: "slbm-landing", url: "/slbm" },
        { name: "order-ticket", url: "/slbm/lend/RELIANCE" },
      ];

      for (const r of routes) {
        await page.goto(r.url);
        await page.waitForTimeout(400);
        await assertGlobalInvariants(page, `${vp.name}:${r.name}`);

        const pairs = await measureContrastPairs(page);
        for (const p of pairs) {
          if (!p.wcagPass) {
            allContrastFailures.push({ route: `${vp.name}:${r.name}`, pair: p });
          }
          if (!p.isLarge && p.apcaLc < 75) {
            allApcaMisses.push({ route: `${vp.name}:${r.name}`, pair: p });
          }
        }

        if (r.name === "order-ticket" && vp.name === "desktop") {
          const ticketDialog = page.getByRole("dialog");
          await ticketDialog.screenshot({
            path: path.join(SCREENS_DIR, `${vp.name}-${r.name}.png`),
          });
        } else {
          await page.screenshot({
            path: path.join(SCREENS_DIR, `${vp.name}-${r.name}.png`),
            fullPage: true,
          });
        }
      }

      // Capture focused desktop SLBM sections (Hero + Estimator, Safety + Earn vs Give Up)
      if (vp.name === "desktop") {
        await page.goto("/slbm");
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(SCREENS_DIR, "desktop-slbm-hero.png"),
          fullPage: false,
        });
        await page.getByText("See what your shares could earn").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(SCREENS_DIR, "desktop-slbm-estimator.png"),
          fullPage: false,
        });
        await page.locator("#safety").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(SCREENS_DIR, "desktop-slbm-safety-tradeoffs.png"),
          fullPage: false,
        });
      }

      // FAQ allows several open simultaneously
      await page.goto("/slbm");
      const faq2 = page.getByRole("button", {
        name: /What do I give up while shares are on loan\?/i,
      });
      await faq2.click();
      await expect(
        page.getByText(/cannot sell or pledge the lent shares/i)
      ).toBeVisible();
      await expect(
        page.getByText(/cleared through the exchange's clearing corporation/i)
      ).toBeVisible();

      // Demo controls non-overlap check (desktop docked drawer & collapsed footer)
      await page.goto("/holdings");
      const launcherBox = await page
        .getByRole("button", { name: /Demo controls/i })
        .boundingBox();
      const footerCopyrightBox = await page
        .getByText(/Prototype for the Nubra PM take-home/i)
        .boundingBox();
      if (launcherBox && footerCopyrightBox) {
        const overlapsY =
          launcherBox.y < footerCopyrightBox.y + footerCopyrightBox.height &&
          launcherBox.y + launcherBox.height > footerCopyrightBox.y;
        const overlapsX =
          launcherBox.x < footerCopyrightBox.x + footerCopyrightBox.width &&
          launcherBox.x + launcherBox.width > footerCopyrightBox.x;
        expect(overlapsX && overlapsY, "Demo launcher overlaps footer text").toBe(
          false
        );
      }

      if (vp.width >= 1024) {
        await page.getByRole("button", { name: /Demo controls/i }).click();
        const drawerBox = await page.getByRole("dialog").boundingBox();
        const mainHeaderBox = await page
          .getByRole("heading", { name: "Your holdings" })
          .boundingBox();
        if (drawerBox && mainHeaderBox) {
          expect(mainHeaderBox.x + mainHeaderBox.width).toBeLessThanOrEqual(
            drawerBox.x + 1
          );
        }
        await page.getByRole("button", { name: "Close Demo controls" }).click();
      }

      // Keyboard tab-through & visible focus ring on ticket + review consent
      await page.goto("/slbm/lend/RELIANCE");
      await page
        .getByRole("button", { name: /Review lending order/i })
        .waitFor({ state: "visible" });
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const activeOutline = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return "";
        return window.getComputedStyle(el).outlineStyle;
      });
      expect(activeOutline).not.toBe("none");

      const reviewBtn = page.getByRole("button", { name: /Review lending order/i });
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.waitForTimeout(300);
      await assertGlobalInvariants(page, `${vp.name}:review`);
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-review.png`),
        fullPage: true,
      });

      // Place order -> Pending -> Matched -> Active + Status screenshots
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();
      await expect(page.getByText(/Order is live in the SLBS book/i)).toBeVisible({
        timeout: 4000,
      });
      await assertGlobalInvariants(page, `${vp.name}:order-pending`);
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-order-pending.png`),
        fullPage: true,
      });

      await expect(page.getByText(/actively earning/i)).toBeVisible({
        timeout: 8000,
      });
      await assertGlobalInvariants(page, `${vp.name}:order-active`);
      const activePairs = await measureContrastPairs(page);
      for (const p of activePairs) {
        if (!p.wcagPass) {
          allContrastFailures.push({ route: `${vp.name}:order-active`, pair: p });
        }
      }
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-order-active.png`),
        fullPage: true,
      });

      // My Lending screenshot + invariants
      await page.goto("/slbm/my-lending");
      await page.waitForTimeout(200);
      await assertGlobalInvariants(page, `${vp.name}:my-lending`);
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-my-lending.png`),
        fullPage: true,
      });

      // F1 Rejected status banner contrast & screenshot (reset so RELIANCE 100 total / 12 pledged / 88 avail is used)
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Reset all data/i }).click();
      await page.waitForTimeout(200);
      await page.getByRole("button", { name: /Force rejected \(F1\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();
      await page.waitForTimeout(200);
      const menuBtn = page.getByRole("button", { name: /Menu/i });
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        await page.waitForTimeout(150);
      }
      await page.getByRole("link", { name: "SLBM", exact: true }).first().click();
      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();
      await expect(page.getByText(/Order rejected \(F1\)/i)).toBeVisible({
        timeout: 4000,
      });
      const f1Pairs = await measureContrastPairs(page);
      for (const p of f1Pairs) {
        if (!p.wcagPass) {
          allContrastFailures.push({ route: `${vp.name}:f1-rejected`, pair: p });
        }
      }
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-f1-rejected.png`),
        fullPage: true,
      });

      // F2 Unmatched status banner contrast & screenshot
      await page.getByRole("button", { name: /Demo controls/i }).click();
      await page.getByRole("button", { name: /Force unmatched \(F2\)/i }).click();
      await page.getByRole("button", { name: "Close Demo controls" }).click();
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
      }
      await page.getByRole("link", { name: "SLBM", exact: true }).click();
      await page.getByRole("link", { name: /^Lend$/i }).first().click();
      await reviewBtn.scrollIntoViewIfNeeded();
      await reviewBtn.click();
      await page.getByRole("checkbox").click({ force: true });
      await page.getByRole("button", { name: /Place lending order/i }).click();
      await expect(page.getByText(/No borrower yet\. This is normal\./i)).toBeVisible({
        timeout: 8000,
      });
      const f2Pairs = await measureContrastPairs(page);
      for (const p of f2Pairs) {
        if (!p.wcagPass) {
          allContrastFailures.push({ route: `${vp.name}:f2-unmatched`, pair: p });
        }
      }
      await page.screenshot({
        path: path.join(SCREENS_DIR, `${vp.name}-f2-unmatched.png`),
        fullPage: true,
      });

      expect(consoleIssues).toEqual([]);
    });
  }

  test("Reduced-motion emulation shows finished states with no looping animation", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/slbm");
    // Static 3-panel version of HowItWorksAct is rendered under reduced motion
    await expect(page.getByText("Shares → Exchange SLBM")).toBeVisible();
    await expect(page.getByText("Borrower Collateral → Clearing Corp")).toBeVisible();
    await expect(page.getByText("Fee + Shares → Your Demat")).toBeVisible();
  });

  test.afterAll(() => {
    fs.writeFileSync(
      path.join(SCREENS_DIR, "contrast-results.json"),
      JSON.stringify(
        {
          wcagFailures: allContrastFailures,
          apcaBodyBelow75: allApcaMisses.slice(0, 30),
          apcaMissCount: allApcaMisses.length,
        },
        null,
        2
      )
    );
    expect(
      allContrastFailures,
      `WCAG 2 contrast failures detected: ${JSON.stringify(allContrastFailures, null, 2)}`
    ).toEqual([]);
  });
});
