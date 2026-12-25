import { expect, test } from "@playwright/test";

test.describe(
  "editorial print and citations",
  { tag: "@journey:course" },
  () => {
    test("print media forces light editorial palette, exact chart bars, unclipped sources, and print masthead even from dark mode", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        localStorage.setItem("madgrades-theme", "dark");
      });
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/courses/gxsj/introduction-to-algorithms?range=5y");

      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Expand the multi-term Sources list when populated in the backing DB.
      const sourcesDetails = page
        .locator(".source-attribution details.citations")
        .first();
      const hasSourcesDetails = (await sourcesDetails.count()) > 0;
      if (hasSourcesDetails) {
        await sourcesDetails.locator("summary").click();
        await expect(sourcesDetails).toHaveAttribute("open", "");
      }

      // Switch GPA by term to Table view to verify scrollable tables unclip in print.
      const gpaCard = page.locator("#gpa-by-term");
      await gpaCard.getByRole("button", { name: "Table", exact: true }).click();
      await expect(gpaCard).toHaveAttribute("data-view", "table");

      // Emulate print media while still in dark mode.
      await page.emulateMedia({ media: "print", colorScheme: "dark" });

      const bodyStyle = await page.evaluate(() => {
        const style = getComputedStyle(document.body);
        return {
          backgroundColor: style.backgroundColor,
          color: style.color,
        };
      });
      expect(bodyStyle.backgroundColor).toBe("rgb(255, 255, 255)");
      expect(bodyStyle.color).toBe("rgb(0, 0, 0)");

      // Grade distribution bars remain visible with exact print color adjust.
      const firstBar = page.locator(".grade-chart .bar").first();
      await expect(firstBar).toBeVisible();
      const barStyle = await firstBar.evaluate((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          backgroundColor: style.backgroundColor,
          printColorAdjust: style.printColorAdjust,
          height: rect.height,
          width: rect.width,
        };
      });
      expect(barStyle.printColorAdjust).toBe("exact");
      expect(barStyle.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
      expect(barStyle.width).toBeGreaterThan(0);
      expect(barStyle.height).toBeGreaterThan(0);

      // Scrollable table container removes max-height and overflow clipping in print.
      const tableWrapStyle = await gpaCard
        .locator("figure > .visually-hidden")
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            maxHeight: style.maxHeight,
            overflowY: style.overflowY,
          };
        });
      expect(tableWrapStyle.maxHeight).toBe("none");
      expect(tableWrapStyle.overflowY).toBe("visible");

      if (hasSourcesDetails) {
        const citationsStyle = await sourcesDetails
          .locator(".citations-list")
          .evaluate((el) => {
            const style = getComputedStyle(el);
            return {
              maxHeight: style.maxHeight,
              overflowY: style.overflowY,
            };
          });
        expect(citationsStyle.maxHeight).toBe("none");
        expect(citationsStyle.overflowY).toBe("visible");
      }

      // Non-printable interactive chrome is hidden.
      await expect(page.locator(".site-header")).toBeHidden();
      await expect(page.locator(".site-footer")).toBeHidden();
      await expect(page.locator("[data-share-trigger]").first()).toBeHidden();
      await expect(page.locator("[data-shortlist-save]").first()).toBeHidden();
      await expect(page.locator(".chart-card .toolbar").first()).toBeHidden();
      await expect(
        page.locator(".source-attribution .report").first(),
      ).toBeHidden();

      // Print-only masthead and colophon render with canonical URL and date.
      const masthead = page.locator(".print-masthead");
      await expect(masthead).toBeVisible();
      await expect(masthead).toContainText("Madgrades");
      await expect(masthead).toContainText("UW-Madison Grade Distributions");

      const colophon = page.locator(".print-colophon");
      await expect(colophon).toBeVisible();
      await expect(colophon).toContainText("/courses/gxsj?range=5y");
      await expect(colophon).toContainText("Retrieved");

      // Also verify GPA-by-term chart bars preserve exact print colors.
      await page.emulateMedia({ media: "screen", colorScheme: "dark" });
      await gpaCard.getByRole("button", { name: "Bars", exact: true }).click();
      await page.emulateMedia({ media: "print", colorScheme: "dark" });
      const gpaBar = page.locator(".gpa-chart .bar-gpa").first();
      await expect(gpaBar).toBeVisible();
      const gpaPrintAdjust = await gpaBar.evaluate(
        (el) => getComputedStyle(el).printColorAdjust,
      );
      expect(gpaPrintAdjust).toBe("exact");
    });

    test("printing opens Sources & calculation and data disclosures, hides their toggles, and restores them afterwards", async ({
      page,
    }) => {
      await page.goto(
        "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
      );
      const sources = page.locator("details#sources");
      await expect(sources).not.toHaveAttribute("open", "");

      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      await expect(sources).toHaveAttribute("open", "");
      await expect(sources.locator("#sources-selection math")).toBeVisible();
      await expect(sources.locator("#sources-cumulative math")).toBeVisible();
      await expect(sources.locator(".sc-chevron")).toBeHidden();
      for (const disclosure of await page
        .locator("details[data-print-expand]")
        .all()) {
        await expect(disclosure).toHaveAttribute("open", "");
      }

      // A PDF of the print preview, for checking by eye (PRINT_PDF=<path>).
      const pdfPath = process.env.PRINT_PDF;
      if (pdfPath !== undefined && pdfPath !== "") {
        await page.pdf({ path: pdfPath, printBackground: true });
      }

      await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
      await page.emulateMedia({ media: "screen" });
      await expect(sources).not.toHaveAttribute("open", "");
    });

    test("prints no empty box for a list that loads when opened, without JavaScript", async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${baseURL ?? ""}/courses/gxsj`);
      await page.emulateMedia({ media: "print" });
      const pending = page.locator(".citations-list[data-lazy-html]");
      expect(await pending.count()).toBeGreaterThan(0);
      await expect(pending.filter({ visible: true })).toHaveCount(0);
      await context.close();
    });

    test("Cite this page renders and copies APA and BibTeX across course, subject, instructor, and semester pages", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        const store = window as unknown as { __copiedTexts?: string[] };
        store.__copiedTexts = [];
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: (text: string) => {
              store.__copiedTexts?.push(text);
              return Promise.resolve();
            },
          },
        });
      });

      // Course page with active filters.
      await page.goto(
        "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
      );
      await page.locator("header.course-heading [data-share-trigger]").click();

      const drawer = page.locator("[data-share-drawer]");
      await expect(drawer).toBeVisible();
      const citeDetails = drawer.locator("[data-share-cite]");
      await expect(citeDetails).toBeVisible();
      await expect(citeDetails).not.toHaveAttribute("open", "");

      await citeDetails.locator("summary").click();
      await expect(citeDetails).toHaveAttribute("open", "");

      const apaText = await drawer.locator("[data-cite-apa]").textContent();
      const bibtexText = await drawer
        .locator("[data-cite-bibtex]")
        .textContent();
      expect(apaText).toContain("PHYSICS 104");
      expect(apaText).toContain("Madgrades");
      expect(apaText).toContain(
        "University of Wisconsin-Madison Office of the Registrar",
      );
      expect(apaText).toContain(
        "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
      );
      expect(apaText).not.toContain("\u2014");

      expect(bibtexText).toContain("@misc{madgrades_physics_104_");
      expect(bibtexText).toContain(
        "University of Wisconsin-Madison Office of the Registrar",
      );
      expect(bibtexText).not.toContain("\u2014");

      // 1-click Copy APA & Copy BibTeX buttons.
      const copyApaBtn = drawer.locator('[data-cite-copy="apa"]');
      await copyApaBtn.click();
      await expect(copyApaBtn).toHaveAttribute("data-copied", "true");
      await expect(copyApaBtn).toContainText("Copied");

      const copyBibBtn = drawer.locator('[data-cite-copy="bibtex"]');
      await copyBibBtn.click();
      await expect(copyBibBtn).toHaveAttribute("data-copied", "true");

      const copiedTexts = await page.evaluate(
        () =>
          (window as unknown as { __copiedTexts?: string[] }).__copiedTexts ??
          [],
      );
      expect(copiedTexts[0]).toBe(apaText);
      expect(copiedTexts[1]).toBe(bibtexText);

      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();

      // Subject page.
      await page.goto("/subjects/266/computer-sciences");
      await page.locator("[data-share-trigger]").click();
      await drawer.locator("[data-share-cite] summary").click();
      await expect(drawer.locator("[data-cite-apa]")).toContainText(
        "Computer Sciences (COMP SCI)",
      );
      await page.keyboard.press("Escape");

      // Instructor page.
      await page.goto("/instructors/kvme/jeff-henriques");
      await page.locator("[data-share-trigger]").click();
      await drawer.locator("[data-share-cite] summary").click();
      await expect(drawer.locator("[data-cite-apa]")).toContainText(
        "JEFF HENRIQUES",
      );
      await page.keyboard.press("Escape");

      // Semester page.
      await page.goto("/terms/spring-2026");
      await page.locator("[data-share-trigger]").click();
      await drawer.locator("[data-share-cite] summary").click();
      await expect(drawer.locator("[data-cite-apa]")).toContainText(
        "Spring 2026",
      );
      await expect(drawer.locator("[data-cite-bibtex]")).toContainText(
        "@misc{madgrades_spring_2026_",
      );
    });

    test("opening Cite this page keeps the share URL box at full height with no scrollbar", async ({
      page,
    }) => {
      await page.goto(
        "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
      );
      await page.locator("header.course-heading [data-share-trigger]").click();

      const drawer = page.locator("[data-share-drawer]");
      const urlBox = drawer.locator("[data-share-url-preview]");
      await expect(urlBox).toBeVisible();
      // Layout height, so the drawer's open animation (a scale transform) does
      // not change the reading.
      const heightBefore = await urlBox.evaluate(
        (el) => (el as HTMLElement).offsetHeight,
      );

      await drawer.locator("[data-share-cite] summary").click();
      await expect(drawer.locator("[data-cite-bibtex]")).toBeVisible();

      // The drawer body scrolls; the URL box inside it must not shrink or scroll.
      const after = await urlBox.evaluate((el) => ({
        height: (el as HTMLElement).offsetHeight,
        overflowsVertically: el.scrollHeight > el.clientHeight,
      }));
      expect(after.height).toBe(heightBefore);
      expect(after.overflowsVertically).toBe(false);
    });
  },
);
