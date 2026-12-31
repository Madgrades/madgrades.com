import { expect, test } from "@playwright/test";
import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "gpa-chart",
  path: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  selector: ".gpa-chart",
});

defineGolden({
  name: "gpa-chart-dots",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: "#gpa-by-term",
});

defineGolden({
  name: "gpa-chart-dots-compare",
  path: "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  selector: "#gpa-by-term",
});

defineGolden({
  name: "gpa-chart-table",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: "#gpa-by-term",
  prepare: async (page) => {
    await page
      .locator("#gpa-by-term")
      .getByRole("button", { name: "Table", exact: true })
      .click();
  },
});

// The table's Sources column: the chart's styles leave each row's report
// icon at its own size.
test.describe("gpa-chart table source cell", () => {
  for (const [locale, tableLabel] of [
    ["en-US", "Table"],
    ["zh-CN", "表格"],
  ] as const) {
    for (const scheme of ["light", "dark"] as const) {
      test.describe(`${locale} ${scheme}`, () => {
        test.use({ locale, colorScheme: scheme });

        test("keeps the report icon small and the row short", async ({
          page,
        }) => {
          await page.goto("/courses/gxsj/introduction-to-algorithms");
          const card = page.locator("#gpa-by-term");
          await card
            .getByRole("button", { name: tableLabel, exact: true })
            .click();
          const row = card.locator("table tbody tr").first();

          // The flag is the link's ::before (term-report-flag.css).
          const flag = await row
            .locator(".source-report-btn")
            .evaluate((link) => {
              const style = getComputedStyle(link, "::before");
              return {
                width: parseFloat(style.width),
                height: parseFloat(style.height),
                mask: style.maskImage,
              };
            });
          expect(flag.width).toBeGreaterThan(0);
          expect(flag.width).toBeLessThanOrEqual(16);
          expect(flag.height).toBeLessThanOrEqual(16);
          expect(flag.mask).toContain("data:image/svg+xml");
          const rowBox = await row.boundingBox();
          expect(rowBox?.height).toBeLessThanOrEqual(80);
        });
      });
    }
  }
});

test.describe("gpa-chart bar hover visibility", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`keeps hovered bar visible with translucent overlay in ${theme} mode`, async ({
      page,
    }) => {
      await page.addInitScript((t) => {
        localStorage.setItem("madgrades-theme", t);
      }, theme);
      await page.goto("/courses/gxsj/introduction-to-algorithms");
      await page
        .locator("#gpa-by-term")
        .getByRole("button", { name: "Bars", exact: true })
        .click();

      const chart = page.locator("#gpa-by-term .gpa-chart");
      const column = chart.locator(".column.clickable").first();
      await column.hover();
      // The overlay fades in; as the fade starts its alpha can read as
      // "3.2e-7", which the pattern below would take for opaque.
      await column.evaluate((el) =>
        Promise.all(el.getAnimations().map((fade) => fade.finished)),
      );

      const { overlayAlpha, barFill, pageBg } = await chart.evaluate((el) => {
        const col = el.querySelector(".column.clickable");
        const bar = el.querySelector(".bar-gpa");
        const bg = col ? getComputedStyle(col).backgroundColor : "";
        const barColor = bar ? getComputedStyle(bar).fill : "";
        const bodyBg = getComputedStyle(document.body).backgroundColor;
        // Parse alpha from rgb()/rgba()/color(srgb r g b / a)
        const slashAlpha = /\/\s*([\d.]+)\s*\)$/.exec(bg);
        const rgbaAlpha = /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)/.exec(bg);
        const alpha =
          slashAlpha?.[1] !== undefined
            ? Number(slashAlpha[1])
            : rgbaAlpha?.[1] !== undefined
              ? Number(rgbaAlpha[1])
              : bg === "transparent"
                ? 0
                : 1;
        return { overlayAlpha: alpha, barFill: barColor, pageBg: bodyBg };
      });

      expect(overlayAlpha).toBeLessThan(0.25);
      expect(barFill).not.toBe("");
      expect(barFill).not.toBe(pageBg);
    });
  }
});
