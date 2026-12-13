import { expect, test, type Page } from "@playwright/test";

// Each shortlist column head shows its codes, its Save chip and its remove
// button in full, inside its own column. Seven shared courses at about
// 1840 px once left about 220 px a column: the remove button ran into the
// next column (#634). On a phone the buttons sit on the first code's row,
// with no empty row of their own.
const sevenCourses = [
  "ngri", // PSYCH 202 Introduction to Psychology
  "ixjw", // COMP SCI/E C E 252, cross-listed
  "zrlg", // CHEM 777 Physical Chemistry of Surfaces
  "puyu", // ENGLISH 177 Literature and Popular Culture
  "plex", // MUSIC 114 Music in Performance
  "mrai", // MATH 758 Introduction to Ergodic Theory
  "kxsx", // PHYSICS 104 General Physics
].join(",");

const widths = [
  { name: "wide desktop", width: 1840, height: 900 },
  { name: "laptop", width: 1366, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "phone", width: 412, height: 915 },
] as const;

const locales = ["en-US", "es", "zh-CN"] as const;

/**
 * Every column head whose parts leave the column or overlap, and with
 * `onCodesRow`, whose buttons are not on the first code's row.
 */
function headProblems(page: Page, onCodesRow: boolean): Promise<string[]> {
  return page.evaluate((onCodesRow) => {
    const problems: string[] = [];
    const inside = (inner: DOMRect, outer: DOMRect) =>
      inner.left >= outer.left - 0.5 &&
      inner.right <= outer.right + 0.5 &&
      inner.top >= outer.top - 0.5 &&
      inner.bottom <= outer.bottom + 0.5;
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 0.5 &&
      b.left < a.right - 0.5 &&
      a.top < b.bottom - 0.5 &&
      b.top < a.bottom - 0.5;
    for (const head of document.querySelectorAll(".shortlist-col-head")) {
      const column = head.getBoundingClientRect();
      const codes = [...head.querySelectorAll(".shortlist-codes > span")];
      const name = codes.map((el) => el.textContent.trim()).join("/");
      const buttons = [...head.querySelectorAll("button")];
      if (buttons.length < 2) {
        problems.push(`${name}: expected Save and remove buttons`);
      }
      // The first code may break at a space to stay beside the buttons, so
      // each of its lines is checked on its own. A cross-listing's other
      // codes stay whole.
      // Measured on the text: an inline-block span has one box however
      // its text wraps.
      codes.slice(1).forEach((code) => {
        const text = document.createRange();
        text.selectNodeContents(code);
        if (text.getClientRects().length > 1) {
          problems.push(`${name}: "${code.textContent.trim()}" wraps`);
        }
      });
      // The buttons never come between one course's codes.
      const lines = codes.flatMap((code) => [...code.getClientRects()]);
      for (const button of buttons) {
        const box = button.getBoundingClientRect();
        if (
          lines.some((line) => line.bottom <= box.top) &&
          lines.some((line) => line.top >= box.bottom)
        ) {
          problems.push(`${name}: ${button.className} between its codes`);
        }
      }
      for (const code of codes) {
        for (const box of code.getClientRects()) {
          if (!inside(box, column)) {
            problems.push(`${name}: code leaves its column`);
          }
          for (const button of buttons) {
            if (overlap(box, button.getBoundingClientRect())) {
              problems.push(`${name}: code under ${button.className}`);
            }
          }
        }
      }
      buttons.forEach((button, i) => {
        const box = button.getBoundingClientRect();
        const label = button.getAttribute("aria-label") ?? "";
        if (label === "") {
          problems.push(`${name}: a button has no label`);
        }
        if (!inside(box, column)) {
          problems.push(`${name}: ${button.className} leaves its column`);
        }
        if (box.height < 48 || box.width < 48) {
          problems.push(
            `${name}: ${button.className} target ${String(Math.round(box.width))}x${String(Math.round(box.height))}`,
          );
        }
        if (button.scrollWidth > button.clientWidth + 1) {
          problems.push(`${name}: ${button.className} clips its label`);
        }
        const next = buttons[i + 1];
        if (next !== undefined && overlap(box, next.getBoundingClientRect())) {
          problems.push(`${name}: buttons overlap`);
        }
      });
      // The chip itself, inside the 48px target's transparent border.
      const firstLine = codes[0]?.getClientRects()[0];
      const firstChip = buttons[0]?.getBoundingClientRect();
      if (
        onCodesRow &&
        firstLine !== undefined &&
        firstChip !== undefined &&
        (firstLine.bottom <= firstChip.top + 8 ||
          firstLine.top >= firstChip.bottom - 8)
      ) {
        problems.push(`${name}: buttons not on the codes' row`);
      }
      const title = head.querySelector(".shortlist-col-title");
      for (const button of buttons) {
        if (
          title !== null &&
          overlap(button.getBoundingClientRect(), title.getBoundingClientRect())
        ) {
          problems.push(`${name}: ${button.className} covers the title`);
        }
      }
    }
    return problems;
  }, onCodesRow);
}

test.describe("shortlist column heads", { tag: "@journey:course" }, () => {
  for (const locale of locales) {
    test.describe(locale, () => {
      test.use({ locale });

      for (const size of widths) {
        test(`fit seven shared courses at ${size.name} width`, async ({
          page,
        }, info) => {
          test.skip(info.project.name !== "desktop", "sizes set per test");
          await page.setViewportSize({
            width: size.width,
            height: size.height,
          });
          await page.goto(`/shortlist?courses=${sevenCourses}`, {
            waitUntil: "networkidle",
          });
          await page.evaluate(() => document.fonts.ready);
          await expect(page.locator(".shortlist-col-head")).toHaveCount(7);
          await expect(
            page.locator(".shortlist-col-head [data-shortlist-bookmark]"),
          ).toHaveCount(7);
          expect(await headProblems(page, size.name === "phone")).toEqual([]);
        });
      }
    });
  }
});
