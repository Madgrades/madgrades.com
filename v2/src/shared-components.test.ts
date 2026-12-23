import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// UI rules 1, 2 and 4 in CLAUDE.md: shared components first, one mechanism
// per concern, theme tokens only. Review only checks screenshots, so a copy
// of a shared component that almost fit would land unnoticed; these checks
// make each kind of fork fail here instead. Each map below lists today's
// known forks with how many each file holds. A file over its count fails.
// A file under it passes, so parallel fixes never conflict here; sweeps
// lower the counts. Where no shared component exists yet, a file may hold
// one more per `fork-allowance: #<issue>` comment naming the issue that
// will remove it.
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
// Inline CSS kept in *-css.ts strings (ui/inline-style) is styling too.
const styled = sourceFiles(/(\.(astro|tsx|css)|-css\.ts)$/);

// An <svg> drawn on the 24 by 24 icon grid is an icon. Icons come from
// ui/icon (`Icon`, `iconMarkup`), so every icon on the site draws the same.
const iconSvg = /<svg\b[^>]*viewBox="0 0 24 24"/g;

/** Islands that draw icons by hand instead of islands/icon. */
const knownIconForks: Readonly<Record<string, number>> = {
  "islands/compare-picker/compare-picker.tsx": 2,
};

// A close or remove control: the close icon, or a multiplication sign or
// cross used as one (not MathML's <mo>×</mo>). The components that own
// closing and removing are not counted.
const closeControl =
  /name="close"|(?<!<mo)>\s*(?:×|✕|✖|&times;|&#215;|&#x[dD]7;)\s*<|\{\s*["'](?:×|✕|✖)["']\s*\}/g;

/** Where the shared close and remove controls live. */
const closeHomes = [
  "ui/filter-chips/",
  "ui/filter-sheet/",
  "ui/overlay-sheet/",
  "ui/close-button/",
  "islands/close-button/",
];

/** Close and remove controls outside their shared component. */
const knownCloseForks: Readonly<Record<string, number>> = {
  "features/course/course-comparison/course-comparison.astro": 1,
  "features/search/compare-banner/compare-banner.astro": 1,
  "features/search/search-page/search-page.astro": 1,
  "ui/baseline-toggle/baseline-toggle.astro": 1,
  // Popups moving to the overlay shell (#809).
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
  // Moved with the page's CSS into its inline string (#821).
  "features/course/course-comparison/course-comparison-css.ts": 4,
  "features/course/course-page/course-page.astro": 7,
  "features/directories/instructors-page/instructors-page.astro": 1,
  "features/majors/major-page/major-page.astro": 1,
  "features/search/search-page/search-page.astro": 2,
  "features/subject/subject-page/subject-page.astro": 2,
  "features/terms/terms-index-page/terms-index-page.astro": 4,
  "islands/entity-select/entity-select.css": 1,
  "islands/prerequisite-checklist/prerequisite-checklist.css": 1,
  "islands/search-box/search-box.css": 2,
  "islands/search-box/search-box-open.css": 2,
  "islands/shortlist-compare/shortlist-compare.css": 1,
};

// A literal color: hex with a letter in it or written as a value (issue
// numbers such as #608 are digits only), a color function, or a named
// color as a CSS value. Colors come from the theme's tokens.
const colorLiteral = new RegExp(
  [
    String.raw`(?<![\w&/-])#(?=[0-9a-f]*[a-f])(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])`,
    String.raw`["':]\s*#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])`,
    String.raw`\s#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\s*[;!]`,
    String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(`,
    String.raw`\b(?:color|background(?:-color)?|fill|stroke|outline(?:-color)?|border(?:-[a-z]+)*|box-shadow|text-shadow|caret-color|accent-color)\s*:[^;{}"'\n]*(?<![\w-])(?:white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink|brown|navy|teal|maroon)(?![\w-])`,
  ].join("|"),
  "gi",
);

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

// A breadcrumb or back link drawn by hand: a class, selector or label
// naming a crumb (quoted, or an expression such as `t(m.breadcrumb)`), a "back" or "back-link" class, or a BreadcrumbList
// written outside the shared builder. Every trail is ui/breadcrumb, so all
// look alike and their structured data is built from what they show.
const breadcrumbFork = new RegExp(
  [
    String.raw`\b(?:class|className|class:list|aria-label|data-[\w-]*)=(?:\{[^}]*|["'\`][^"'\`]*)crumb`,
    String.raw`\bclass(?:Name)?=\{?["'\`](?:[^"'\`]*\s)?back(?:-link)?(?=["'\`\s])`,
    String.raw`\.[\w-]*crumb[\w-]*\s*[{,:]`,
    String.raw`BreadcrumbList`,
  ].join("|"),
  "gi",
);

/** Where the shared breadcrumb and its structured data live. */
const breadcrumbHomes = [
  "ui/breadcrumb/",
  "site/machine-readable/structured-data.ts",
];

/** Hand-drawn breadcrumbs and back links, to move to ui/breadcrumb. */
const knownBreadcrumbForks: Readonly<Record<string, number>> = {};

function countOf(pattern: RegExp): (text: string) => number {
  return (text) => [...text.matchAll(pattern)].length;
}

/** How many forks each file may hold: its known count plus its allowances. */
function overCount(
  found: Readonly<Record<string, number>>,
  known: Readonly<Record<string, number>>,
): string[] {
  return Object.entries(found).flatMap(([file, count]) => {
    const allowances = [
      ...readFileSync(srcDir + file, "utf8").matchAll(/fork-allowance: #\d+/g),
    ].length;
    const allowed = (known[file] ?? 0) + allowances;
    return count > allowed
      ? [`${file}: ${String(count)}, allowed ${String(allowed)}`]
      : [];
  });
}

const colorFiles = sourceFiles(/\.(astro|tsx|ts|css)$/).filter(
  (file) => !Object.keys(colorHomes).some((home) => file.startsWith(home)),
);

describe("shared components", () => {
  it.each([
    [
      "icons outside ui/icon",
      // The island icon draws ui/primitives' shapes.
      markup.filter((file) => !file.startsWith("islands/icon/")),
      countOf(iconSvg),
      knownIconForks,
      "ui/icon",
    ],
    [
      "close and remove controls",
      markup.filter(
        (file) => !closeHomes.some((home) => file.startsWith(home)),
      ),
      countOf(closeControl),
      knownCloseForks,
      "ui/close-button",
    ],
    [
      "chip and pill styles outside ui/",
      styled.filter(
        (file) => !file.startsWith("ui/") && !file.startsWith("theme/"),
      ),
      chipClassNames,
      knownChipForks,
      "the chip and pill components in ui/",
    ],
    [
      "literal colors outside the theme",
      colorFiles,
      countOf(colorLiteral),
      knownColorForks,
      "the theme's color tokens",
    ],
    [
      "breadcrumbs outside ui/breadcrumb",
      [...styled, ...sourceFiles(/\.ts$/)].filter(
        (file) => !breadcrumbHomes.some((home) => file.startsWith(home)),
      ),
      countOf(breadcrumbFork),
      knownBreadcrumbForks,
      "ui/breadcrumb",
    ],
  ] as const)(
    "%s stay within the known forks",
    (_, files, measure, known, shared) => {
      expect(
        overCount(counts(files, measure), known),
        `Use ${shared} instead (CLAUDE.md, UI rule 13). If it can't be used yet, add a \`fork-allowance: #<issue>\` comment naming the issue that removes the fork.`,
      ).toEqual([]);
    },
  );

  it("names only color homes that exist", () => {
    const files = sourceFiles(/./);
    for (const home of Object.keys(colorHomes)) {
      expect(files.some((file) => file.startsWith(home))).toBe(true);
    }
  });
});
