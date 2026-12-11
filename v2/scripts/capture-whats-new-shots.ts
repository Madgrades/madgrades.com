// Captures the product screenshots on the What's new page: each shot in
// light and dark, in every locale, at a phone's width and 2x density, saved
// as AVIF and WebP at 1x and 2x. They are made here, not by astro:assets,
// because the page renders on demand and would resize them per request.
// Run against the hermetic stack or the beta site:
//   node scripts/capture-whats-new-shots.ts [base-url]
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:4321";
const out = "src/features/whats-new/whats-new-page/shots";
const locales = ["en", "es", "zh-CN"] as const;
const themes = ["light", "dark"] as const;
const course = "/courses/gxsj";

interface Shot {
  readonly name: string;
  /** Opens what the shot shows and returns the area to capture. */
  readonly prepare: (page: Page) => Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

/** Where an element sits on the whole page, not in the viewport. */
async function box(page: Page, selector: string) {
  const element = page.locator(selector).first();
  await element.scrollIntoViewIfNeeded();
  const found = await element.boundingBox();
  if (found === null) {
    throw new Error(`nothing to capture at ${selector}`);
  }
  const scrollY = await page.evaluate(() => window.scrollY);
  return { ...found, y: found.y + scrollY };
}

const shots: readonly Shot[] = [
  {
    // The † panel: the GPA math, then each registrar report with its PDF
    // page, CSV lines and report button.
    name: "sources",
    prepare: async (page) => {
      await page.locator("#sources summary").click();
      const panel = await box(page, "#sources");
      return { x: 0, y: panel.y - 12, width: 390, height: 480 };
    },
  },
  {
    // Share, with Cite this page open.
    name: "cite",
    prepare: async (page) => {
      await page.locator("[data-share-trigger]").first().click();
      await page.locator("details[data-share-cite] summary").click();
      const drawer = await box(page, "dialog[data-share-drawer]");
      return { x: 0, y: drawer.y, width: 390, height: 600 };
    },
  },
  {
    // A course page on a phone: the grade chart first.
    name: "phone",
    prepare: () => Promise.resolve({ x: 0, y: 0, width: 390, height: 640 }),
  },
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const locale of locales) {
  for (const theme of themes) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      colorScheme: theme,
      reducedMotion: "reduce",
    });
    await context.addInitScript(() => {
      localStorage.setItem("madgrades.betaWelcome.v1", "1");
      localStorage.setItem("madgrades.whatsNew.seen.v1", "new-madgrades");
    });
    const page = await context.newPage();
    await page.goto(
      `${base}/lang?to=${locale}&back=${encodeURIComponent("/about")}`,
    );
    for (const shot of shots) {
      await page.goto(`${base}${course}`, { waitUntil: "networkidle" });
      // The beta bar and the page corner are about the site, not the feature.
      await page.addStyleTag({
        content:
          "[data-beta-banner] { display: none !important; } [data-page-corner] { visibility: hidden !important; }",
      });
      const clip = await shot.prepare(page);
      await page.waitForTimeout(400);
      const png = await page.screenshot({ clip, fullPage: true });
      const file = `${out}/${shot.name}-${theme}-${locale}`;
      for (const width of [390, 780]) {
        const resized = sharp(png).resize({ width });
        await resized
          .clone()
          .avif({ quality: 60 })
          .toFile(`${file}-${String(width)}.avif`);
        await resized
          .clone()
          .webp({ quality: 82 })
          .toFile(`${file}-${String(width)}.webp`);
      }
    }
    await context.close();
  }
}
await browser.close();
