import { expect, test, type Locator, type Page } from "@playwright/test";

// A † is a footnote mark: every one links to a footnote on the same page,
// below it, that starts with the same mark (docs/DESIGN.md, Footnotes;
// docs/GPA-PROVENANCE.md). Two footnotes on one page get distinct marks.
const pages = [
  "/courses/gxsj/introduction-to-algorithms",
  "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  "/instructors/wupnv/gage-bonner",
  "/subjects/266/computer-sciences",
  "/terms/spring-2026",
  "/shortlist?courses=gxsj,gmup",
  "/shortlist?courses=gxsj,gmup,kxsx&view=cards",
];

const footnoteLinks = (page: Page): Locator =>
  page.locator("a").filter({ hasText: /^\s*[†‡§]\d*\s*$/ });

interface Dagger {
  readonly mark: string;
  readonly href: string;
  /** Whether the target exists and follows the link in document order. */
  readonly below: boolean;
  /** The first footnote mark the target shows. */
  readonly targetMark: string | undefined;
}

async function daggers(page: Page): Promise<Dagger[]> {
  return footnoteLinks(page).evaluateAll((links) =>
    links.map((link) => {
      const href = link.getAttribute("href") ?? "";
      const target = href.startsWith("#")
        ? document.getElementById(decodeURIComponent(href.slice(1)))
        : null;
      return {
        mark: link.textContent.trim(),
        href,
        below:
          target !== null &&
          (link.compareDocumentPosition(target) &
            Node.DOCUMENT_POSITION_FOLLOWING) !==
            0,
        targetMark: target
          ?.querySelector("[data-footnote-mark]")
          ?.textContent.trim(),
      };
    }),
  );
}

test.describe("footnotes", { tag: "@journey:course" }, () => {
  for (const path of pages) {
    test(`every dagger on ${path} links to its footnote below`, async ({
      page,
    }) => {
      await page.goto(path);
      if (path.startsWith("/shortlist")) {
        await expect(page.locator("[data-footnote]").first()).toBeAttached();
      }
      // Open any deferred citation disclosures so every § row loads before we
      // check that every mark resolves to a matching footnote below it.
      const lazyDisclosures = page.locator(
        "details[data-citation-prefix]:has([data-lazy-html])",
      );
      if ((await lazyDisclosures.count()) > 0) {
        await lazyDisclosures.evaluateAll((list) => {
          for (const el of list) {
            (el as HTMLDetailsElement).open = true;
          }
        });
        await expect(
          page.locator("details[data-citation-prefix] [data-lazy-html]"),
        ).toHaveCount(0);
      }
      const found = await daggers(page);
      expect(found.length).toBeGreaterThan(0);
      for (const dagger of found) {
        expect(dagger.href, "a dagger never leaves the page").toMatch(/^#./);
        expect(dagger.below, `${dagger.href} is below its dagger`).toBe(true);
        expect(dagger.targetMark, `${dagger.href} shows its mark`).toBe(
          dagger.mark,
        );
      }
      // One mark, one footnote: a † or ‡ names a single footnote on the page.
      const byMark = new Map<string, Set<string>>();
      for (const dagger of found.filter((d) => d.mark !== "§")) {
        byMark.set(
          dagger.mark,
          (byMark.get(dagger.mark) ?? new Set()).add(dagger.href),
        );
      }
      for (const [mark, hrefs] of byMark) {
        expect([...hrefs], `${mark} names one footnote`).toHaveLength(1);
      }
    });
  }

  test("each compare page dagger lands on its footnote, and Back returns to it", async ({
    page,
  }) => {
    await page.goto(
      "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
    );
    const cards = page.locator(".summary-card");
    const marks = ["†", "‡"];
    for (const [index, mark] of marks.entries()) {
      const dagger = cards.nth(index).locator("a.gpa-footnote");
      await expect(dagger).toHaveText(mark);
      const href = (await dagger.getAttribute("href")) ?? "";
      await dagger.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      const footnote = page.locator(href);
      await expect(footnote).toBeFocused();
      await expect(footnote).toBeInViewport();
      await expect(footnote.locator("[data-footnote-mark]").first()).toHaveText(
        mark,
      );
      const shown = await cards.nth(index).locator(".numeral.big").innerText();
      await expect(footnote.locator(".math-result")).toHaveText(shown);

      await page.goBack();
      await expect(page).not.toHaveURL(/#/);
      await expect(dagger).toBeFocused();
      await expect(dagger).toBeInViewport();
    }
    // The legend's daggers name the same two footnotes.
    const legend = page.locator(".grade-chart .legend").first();
    await expect(legend.locator("a.gpa-footnote")).toHaveText(marks);
  });

  test("a GPA by term table dagger lands on its term's footnote", async ({
    page,
  }) => {
    await page.goto("/subjects/266/computer-sciences");
    const card = page.locator("#gpa-by-term");
    await card.getByRole("button", { name: "Table", exact: true }).click();
    const dagger = card.locator("a.term-cite").first();
    await expect(dagger).toHaveText("§");
    const href = (await dagger.getAttribute("href")) ?? "";
    await dagger.click();
    const row = page.locator(`[id="${href.slice(1)}"]`);
    await expect(row).toBeFocused();
    await expect(row.locator("[data-footnote-mark]")).toHaveText("§");
    await page.goBack();
    await expect(dagger).toBeFocused();
  });

  test("a course page GPA by term table dagger lazy-loads its term's footnote and Back returns to it", async ({
    page,
  }) => {
    await page.goto("/courses/gxsj/introduction-to-algorithms");
    const card = page.locator("#gpa-by-term");
    await expect(
      card.locator(".citations-list[data-lazy-html]"),
    ).toBeAttached();
    await card.getByRole("button", { name: "Table", exact: true }).click();
    const dagger = card.locator("a.term-cite").first();
    await expect(dagger).toHaveText("§");
    const href = (await dagger.getAttribute("href")) ?? "";
    await dagger.click();
    const row = page.locator(`[id="${href.slice(1)}"]`);
    await expect(row).toBeVisible();
    await expect(row).toBeFocused();
    await expect(row.locator("[data-footnote-mark]")).toHaveText("§");
    await expect(row.locator(".citation-gpa math")).toBeVisible();
    await page.goBack();
    await expect(dagger).toBeFocused();
  });

  test("each shortlist dagger lands on its footnote on the shortlist", async ({
    page,
  }) => {
    await page.goto("/shortlist?courses=gxsj,gmup,kxsx&view=cards");
    const links = page.locator("a.shortlist-gpa-footnote");
    await expect(links).toHaveText(["†1", "†2", "†3"]);
    for (const index of [0, 1, 2]) {
      const dagger = links.nth(index);
      const href = (await dagger.getAttribute("href")) ?? "";
      await dagger.click();
      expect(new URL(page.url()).pathname).toBe("/shortlist");
      const footnote = page.locator(`[id="${href.slice(1)}"]`);
      await expect(footnote).toBeFocused();
      await expect(footnote).toBeInViewport();
      await expect(footnote.locator("[data-footnote-mark]")).toHaveText(
        `†${String(index + 1)}`,
      );
      await page.goBack();
      await expect(dagger).toBeFocused();
    }
  });
});
