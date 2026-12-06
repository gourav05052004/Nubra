import { expect, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

export function attachConsoleGuards(page: Page): string[] {
  const issues: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      issues.push(`[console.${msg.type()}] ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    issues.push(`[pageerror] ${err.message}`);
  });
  return issues;
}

export async function assertGlobalInvariants(page: Page, routeLabel: string) {
  await page.evaluate(() => document.fonts.ready);

  // 1. No horizontal overflow
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflow.scrollWidth,
    `Horizontal overflow on ${routeLabel}: ${overflow.scrollWidth} > ${overflow.innerWidth}`
  ).toBeLessThanOrEqual(overflow.innerWidth);

  // 2. Computed border-radius is 0px on every visible element
  const nonZeroRadius = await page.evaluate(() => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll("*")) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const r = [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomLeftRadius,
        style.borderBottomRightRadius,
      ];
      if (r.some((val) => val !== "0px")) {
        bad.push(`${el.tagName}.${el.className}: ${r.join("/")}`);
        if (bad.length >= 5) break;
      }
    }
    return bad;
  });
  expect(nonZeroRadius, `Non-zero border-radius on ${routeLabel}`).toEqual([]);

  // 3. Font families loaded & applied
  const fontCheck = await page.evaluate(() => {
    const bodyFont = window.getComputedStyle(document.body).fontFamily;
    const h = document.querySelector("h1, h2");
    const headingFont = h ? window.getComputedStyle(h).fontFamily : bodyFont;
    const loadedFamilies = Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/["']/g, ""));
    return {
      bodyFont,
      headingFont,
      loadedFamilies: [...new Set(loadedFamilies)],
    };
  });
  expect(fontCheck.bodyFont).toContain("IBM Plex Mono");
  expect(fontCheck.headingFont).toContain("IBM Plex Sans");
  expect(fontCheck.loadedFamilies).toContain("IBM Plex Mono");
  expect(fontCheck.loadedFamilies).toContain("IBM Plex Sans");

  // 4. axe-core zero serious/critical violations
  const axe = await new AxeBuilder({ page }).analyze();
  const severe = axe.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(
    severe,
    `Axe serious/critical violations on ${routeLabel}: ${JSON.stringify(
      severe.map((s) => ({ id: s.id, impact: s.impact, nodes: s.nodes.length }))
    )}`
  ).toEqual([]);
}

export interface ContrastPair {
  sample: string;
  fg: string;
  bg: string;
  fontSizePx: number;
  isLarge: boolean;
  wcag2: number;
  wcagPass: boolean;
  apcaLc: number;
}

export async function measureContrastPairs(page: Page): Promise<ContrastPair[]> {
  return page.evaluate(() => {
    function parseRgb(str: string): [number, number, number, number] | null {
      const m = str.match(
        /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/
      );
      if (!m) return null;
      return [
        Number(m[1]),
        Number(m[2]),
        Number(m[3]),
        m[4] !== undefined ? Number(m[4]) : 1,
      ];
    }

    function composite(
      fg: [number, number, number, number],
      bg: [number, number, number]
    ): [number, number, number] {
      const a = fg[3];
      return [
        Math.round(fg[0] * a + bg[0] * (1 - a)),
        Math.round(fg[1] * a + bg[1] * (1 - a)),
        Math.round(fg[2] * a + bg[2] * (1 - a)),
      ];
    }

    function getEffectiveBg(el: Element): [number, number, number] {
      const stack: [number, number, number, number][] = [];
      let cur: Element | null = el;
      while (cur) {
        const bg = parseRgb(window.getComputedStyle(cur).backgroundColor);
        if (bg && bg[3] > 0) {
          stack.unshift(bg);
          if (bg[3] === 1) break;
        }
        cur = cur.parentElement;
      }
      let rgb: [number, number, number] = [244, 241, 234]; // --ground fallback
      for (const layer of stack) {
        rgb = composite(layer, rgb);
      }
      return rgb;
    }

    function relLuminance([r, g, b]: [number, number, number]): number {
      const toLin = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    }

    function wcagRatio(
      fg: [number, number, number],
      bg: [number, number, number]
    ): number {
      const l1 = relLuminance(fg);
      const l2 = relLuminance(bg);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
    }

    // APCA W3 0.0.98G-4g approximation
    function apcaContrast(
      fg: [number, number, number],
      bg: [number, number, number]
    ): number {
      const sRGBtoY = ([r, g, b]: [number, number, number]) =>
        0.2126729 * Math.pow(r / 255, 2.4) +
        0.7151522 * Math.pow(g / 255, 2.4) +
        0.072175 * Math.pow(b / 255, 2.4);

      let txtY = sRGBtoY(fg);
      let bgY = sRGBtoY(bg);
      const blkThrs = 0.022;
      const blkClmp = 1.414;
      if (txtY < blkThrs) txtY += Math.pow(blkThrs - txtY, blkClmp);
      if (bgY < blkThrs) bgY += Math.pow(blkThrs - bgY, blkClmp);
      if (Math.abs(bgY - txtY) < 0.0005) return 0;

      let SAPC = 0;
      let outputContrast = 0;
      if (bgY > txtY) {
        SAPC = (Math.pow(bgY, 0.56) - Math.pow(txtY, 0.57)) * 1.14;
        outputContrast = SAPC < 0.1 ? 0 : (SAPC - 0.027) * 100;
      } else {
        SAPC = (Math.pow(bgY, 0.65) - Math.pow(txtY, 0.62)) * 1.14;
        outputContrast = SAPC > -0.1 ? 0 : (SAPC + 0.027) * 100;
      }
      return Number(Math.abs(outputContrast).toFixed(1));
    }

    const seen = new Set<string>();
    const results: ContrastPair[] = [];

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );
    let node: Node | null = walker.nextNode();
    while (node) {
      const text = (node.textContent || "").trim();
      const el = node.parentElement;
      if (text && el) {
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 0 &&
          rect.height > 0 &&
          !el.classList.contains("sr-only")
        ) {
          const fgParsed = parseRgb(style.color);
          if (fgParsed) {
            const bgRgb = getEffectiveBg(el);
            const fgRgb = composite(fgParsed, bgRgb);
            const fontSizePx = parseFloat(style.fontSize) || 16;
            const weight = parseInt(style.fontWeight, 10) || 400;
            const isLarge =
              fontSizePx >= 24 || (fontSizePx >= 18.66 && weight >= 700);
            const wcag2 = wcagRatio(fgRgb, bgRgb);
            const apcaLc = apcaContrast(fgRgb, bgRgb);
            const key = `${fgRgb.join(",")}|${bgRgb.join(",")}|${isLarge}`;
            if (!seen.has(key)) {
              seen.add(key);
              results.push({
                sample: text.slice(0, 48),
                fg: `rgb(${fgRgb.join(",")})`,
                bg: `rgb(${bgRgb.join(",")})`,
                fontSizePx,
                isLarge,
                wcag2,
                wcagPass: wcag2 >= (isLarge ? 3.0 : 4.5),
                apcaLc,
              });
            }
          }
        }
      }
      node = walker.nextNode();
    }

    return results;
  });
}
