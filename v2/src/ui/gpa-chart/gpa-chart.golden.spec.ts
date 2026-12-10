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
  prepare: async (page) => {
    await page
      .locator("#gpa-by-term")
      .getByRole("button", { name: "Dots", exact: true })
      .click();
  },
});

defineGolden({
  name: "gpa-chart-dots-compare",
  path: "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  selector: "#gpa-by-term",
  prepare: async (page) => {
    await page
      .locator("#gpa-by-term")
      .getByRole("button", { name: "Dots", exact: true })
      .click();
  },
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

test.describe("gpa-chart bar hover visibility", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`keeps hovered bar visible with translucent overlay in ${theme} mode`, async ({
      page,
    }) => {
      await page.addInitScript((t) => {
        localStorage.setItem("madgrades-theme", t);
      }, theme);
      await page.goto("/courses/gxsj/introduction-to-algorithms");

      const chart = page.locator("#gpa-by-term .gpa-chart");
      const column = chart.locator(".column.clickable").first();
      await column.hover();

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
