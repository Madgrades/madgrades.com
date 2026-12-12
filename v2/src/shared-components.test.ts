import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// UI rules 1, 2 and 4 in CLAUDE.md: shared components first, one mechanism
// per concern, theme tokens only. Review only checks screenshots, so a copy
// of a shared component that almost fit would land unnoticed; these checks
// make each kind of fork fail here instead. Each map below lists today's
// known forks with how many each file holds. The counts only go down: a
// file with more fails, and a file with fewer fails until its entry is
// lowered or removed, so a fixed fork can't quietly come back.
const srcDir = fileURLToPath(new URL(".", import.meta.url));

function sourceFiles(pattern: RegExp): string[] {
  return readdirSync(srcDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter(
      (file) =>
        pattern.test(file) &&
        !/\.(test|spec|stories|fixtures)\.[^/]+$/.test(file) &&
        !file.startsWith("gen/") &&
        !file.startsWith("i18n/locales/"),
    );
}

/** Each file's count of `pattern`, for files with at least one. */
function counts(
  files: readonly string[],
  measure: (text: string) => number,
): Record<string, number> {
  const found: Record<string, number> = {};
  for (const file of files) {
    const count = measure(readFileSync(srcDir + file, "utf8"));
    if (count > 0) {
      found[file] = count;
    }
  }
  return found;
}

const markup = sourceFiles(/\.(astro|tsx)$/);
const styled = sourceFiles(/\.(astro|tsx|css)$/);

// An <svg> drawn on the 24 by 24 icon grid is an icon. Icons come from
// ui/icon (`Icon`, `iconMarkup`), so every icon on the site draws the same.
const iconSvg = /<svg\b[^>]*viewBox="0 0 24 24"/g;

/** Islands that draw icons by hand; islands can't import ui/ yet. */
const knownIconForks: Readonly<Record<string, number>> = {
  "islands/compare-picker/compare-picker.tsx": 2,
  "islands/entity-select/entity-select.tsx": 1,
  "islands/option-select/option-select.tsx": 1,
  "islands/search-box/search-box.tsx": 6,
  "islands/shortlist-compare/shortlist-add-course.tsx": 1,
  "islands/shortlist-compare/shortlist-bookmark-button.tsx": 1,
  "islands/shortlist-compare/shortlist-columns.tsx": 2,
  "islands/shortlist-compare/shortlist-compare.tsx": 9,
};

// A close or remove control: the close icon or a multiplication sign used
// as one. Chips remove through ui/filter-chips (not counted); popups close
// through the overlay shell.
const closeControl = /name="close"|>\s*(?:×|&times;)\s*</g;

/** Close and remove controls outside their shared component. */
const knownCloseForks: Readonly<Record<string, number>> = {
  "features/course/course-comparison/course-comparison.astro": 1,
  "features/course/course-page/course-page.astro": 3,
  "features/directories/directory-chrome/directory-chrome.astro": 1,
  "features/search/compare-banner/compare-banner.astro": 1,
  "features/search/search-page/search-page.astro": 1,
  "islands/entity-select/entity-select.tsx": 1,
  "ui/baseline-toggle/baseline-toggle.astro": 1,
  "ui/beta-banner/beta-banner.astro": 1,
  "ui/sponsor-banner/sponsor-banner.astro": 1,
  // Popups: the overlay audit owns these.
  "ui/filter-sheet/filter-sheet.astro": 1,
  "ui/page-corner/page-corner.astro": 1,
  "ui/share-button/share-drawer.astro": 1,
};

// A CSS rule for a chip or pill class. Chips are styled in ui/ and the
// theme only.
function chipClassNames(text: string): number {
  const names = new Set<string>();
  for (const rule of text.matchAll(/([^{}]*)\{/g)) {
    for (const name of (rule[1] ?? "").matchAll(
      /\.([\w-]*(?:chip|pill)[\w-]*)/g,
    )) {
      names.add(name[1] ?? "");
    }
  }
  return names.size;
}

/** Files outside ui/ that style their own chips or pills. */
const knownChipForks: Readonly<Record<string, number>> = {
  "features/about/about-page/about-page.astro": 1,
  "features/course/course-comparison/course-comparison.astro": 4,
  "features/course/course-page/course-page.astro": 7,
  "features/directories/instructors-page/instructors-page.astro": 1,
  "features/home/offered-next-term/offered-next-term.astro": 2,
  "features/majors/major-page/major-page.astro": 1,
  "features/search/search-page/search-page.astro": 2,
  "features/subject/subject-page/subject-page.astro": 2,
  "features/terms/term-detail-page/term-detail-page.astro": 3,
  "features/terms/terms-index-page/terms-index-page.astro": 4,
  "islands/entity-select/entity-select.css": 1,
  "islands/prerequisite-checklist/prerequisite-checklist.css": 1,
  "islands/search-box/search-box.css": 4,
  "islands/shortlist-compare/shortlist-compare.css": 1,
};

// A literal color: hex with a letter in it or written as a value (issue
// numbers such as #608 are digits only), a color function, or a named
// color as a CSS value. Colors come from the theme's tokens.
const colorLiteral =
  /(?<![\w&/-])#(?=[0-9a-f]*[a-f])(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|["':]\s*#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(?:color|background|fill|stroke|border[\w-]*)\s*:\s*(?:white|black)\b/gi;

/** Files allowed literal colors, and why. */
const colorHomes: Readonly<Record<string, string>> = {
  "theme/": "defines the tokens",
  "ui/page-layout/page-layout.astro":
    "the theme-color meta tag takes a literal, before CSS loads",
  "site/og/": "Open Graph PNGs are drawn without the page's CSS",
  "domain/share/qr-code.ts": "QR codes are drawn without the page's CSS",
};

/** Literal colors outside the theme, to move to tokens. */
const knownColorForks: Readonly<Record<string, number>> = {
  "features/search/search-filters/search-filters.astro": 2,
  "islands/search-box/search-box.css": 1,
};

function countOf(pattern: RegExp): (text: string) => number {
  return (text) => [...text.matchAll(pattern)].length;
}

const colorFiles = sourceFiles(/\.(astro|tsx|ts|css)$/).filter(
  (file) => !Object.keys(colorHomes).some((home) => file.startsWith(home)),
);

describe("shared components", () => {
  it.each([
    ["icons outside ui/icon", markup, countOf(iconSvg), knownIconForks],
    [
      "close and remove controls",
      markup.filter((file) => !file.startsWith("ui/filter-chips/")),
      countOf(closeControl),
      knownCloseForks,
    ],
    [
      "chip and pill styles outside ui/",
      styled.filter(
        (file) => !file.startsWith("ui/") && !file.startsWith("theme/"),
      ),
      chipClassNames,
      knownChipForks,
    ],
    [
      "literal colors outside the theme",
      colorFiles,
      countOf(colorLiteral),
      knownColorForks,
    ],
  ] as const)(
    "%s match the known forks, which only shrink",
    (_, files, measure, known) => {
      expect(counts(files, measure)).toEqual(known);
    },
  );

  it("names only color homes that exist", () => {
    const files = sourceFiles(/./);
    for (const home of Object.keys(colorHomes)) {
      expect(files.some((file) => file.startsWith(home))).toBe(true);
    }
  });
});
