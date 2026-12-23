import { expect, test } from "@playwright/test";

// Every calculation the site shows is typeset as MathML, the same style as
// "Sources & calculation" (docs/DESIGN.md, Formulas). A number beside ×, ÷
// or =, a sum sign, a "(...) / n" fraction or a plain list of grade counts
// in the page's text outside <math> is a calculation in plain text.
const pages = [
  "/",
  "/courses/gxsj/introduction-to-algorithms",
  "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  "/instructors/wupnv/gage-bonner",
  "/subjects/266/computer-sciences",
  "/subjects",
  "/instructors",
  "/terms",
  "/terms/spring-2026",
  "/search?query=calculus",
  "/shortlist?courses=gxsj,gmup",
  "/shortlist?courses=gxsj,gmup,kxsx&view=cards",
  "/about",
  "/whats-new",
  "/ai",
  "/privacy",
  "/terms-of-use",
];

const plainCalculation = [
  /\d\s*[×÷=]\s*[\d(]/,
  /\)\s*\/\s*\d/,
  /[Σ∑]/,
  // "A 12, AB 8, B 5": a GPA's inputs written out as text.
  /\bA\s\d[\d,]*, AB\s\d/,
];

test.describe("math style", { tag: "@journey:course" }, () => {
  for (const path of pages) {
    test(`${path} typesets every calculation as MathML`, async ({ page }) => {
      const response = await page.goto(path, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);
      if (path.startsWith("/shortlist")) {
        await expect(page.locator("[data-footnote]").first()).toBeAttached();
      }
      // Every text node, shown or folded away, except those inside <math>
      // and in scripts and styles.
      const texts = await page.evaluate(() => {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          {
            acceptNode: (node) =>
              node.parentElement?.closest("math, script, style, template") ===
              null
                ? NodeFilter.FILTER_ACCEPT
                : NodeFilter.FILTER_REJECT,
          },
        );
        const found: string[] = [];
        // A calculation can span several text nodes of one element.
        const blocks = new Map<Element, string>();
        for (
          let node = walker.nextNode();
          node !== null;
          node = walker.nextNode()
        ) {
          const parent = node.parentElement;
          if (parent !== null) {
            blocks.set(
              parent,
              (blocks.get(parent) ?? "") + (node.nodeValue ?? ""),
            );
          }
        }
        for (const text of blocks.values()) {
          found.push(text.replace(/\s+/g, " ").trim());
        }
        return found;
      });
      const plain = texts.filter((text) =>
        plainCalculation.some((pattern) => pattern.test(text)),
      );
      expect(plain, "calculations outside <math>").toEqual([]);
    });
  }
});
