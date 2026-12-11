import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Every GPA the site shows must link its calculation and Registrar sources
// (docs/GPA-PROVENANCE.md). Pages print a headline GPA through
// ui/gpa-value, which requires a sources link; only the modules below may
// format a GPA themselves, each because it carries its own citation.
const srcDir = fileURLToPath(new URL(".", import.meta.url));
const formatsGpa = /\bformat(?:Short)?Gpa\(|\b\w*gpa\w*(?:\.\w+)*\.toFixed\(/i;

/** Modules that format a GPA and cite it themselves, and how. */
const cites: Readonly<Record<string, string>> = {
  "i18n/format.ts": "defines the formatters",
  "ui/gpa-value/gpa-value.astro": "the cited GPA figure",
  "ui/sources-calculation/sources-calculation.astro": "is the citation",
  "ui/grade-chart/grade-chart-layout.ts":
    "legend GPAs link to their Sources block",
  "islands/shortlist-compare/shortlist-format.ts":
    "island formatter; callers add each GPA's dagger to its footnote",
  "islands/shortlist-compare/shortlist-columns.tsx":
    "each GPA's dagger links to its footnote at the bottom of the shortlist",
  "islands/shortlist-compare/shortlist-compare.tsx":
    "each GPA's dagger links to its footnote at the bottom of the shortlist",
  "islands/shortlist-compare/shortlist-footnotes.tsx":
    "is the citation: each GPA's calculation and a link to its Registrar reports",
  "domain/course/term-citations.ts": "the report prefill for a cited term row",
  "site/machine-readable/markdown-grades.ts":
    "ends each Markdown copy with its formula and Registrar sources",
  "features/course/course-markdown.ts": "Markdown copy with a Sources section",
  "features/instructor/instructor-markdown.ts":
    "Markdown copy with a Sources section",
  "features/subject/subject-markdown.ts":
    "Markdown copy with a Sources section",
  "site/og/og-card-svg.ts": "image; its credit line names the range and source",
  "ui/save-image/save-image.astro":
    "image; its credit names the page and the Registrar",
  "features/course/course-heading/course-heading.astro":
    "headline GPA through GpaValue; the drift hint's 5-year GPA links to the Last 5 yrs page, whose headline cites it",
  "ui/gpa-chart/gpa-chart-rows.ts":
    "each table GPA's § links to its term's citation row; tooltips repeat the table (#592)",
  "ui/source-attribution/citation-rows.ts":
    "is the citation: a term's GPA beside its counts, Registrar page and CSV rows",
};

/**
 * Modules cited through the page they open (#597): each row or option links
 * to a page whose headline GPA is cited by GpaValue. List rows show grade
 * counts and shares, never a GPA; a picker option's note is the headline GPA
 * its pick opens (#590), since native `<select>` text can't hold a link.
 */
const citedByPage: Readonly<
  Record<string, { readonly shows: "counts and shares" | "the opened GPA" }>
> = {
  "ui/directory-row/directory-row.astro": { shows: "counts and shares" },
  "ui/course-card/course-card.astro": { shows: "counts and shares" },
  "ui/course-cues/course-cues.astro": { shows: "counts and shares" },
  "ui/grade-spark/grade-spark.astro": { shows: "counts and shares" },
  "islands/search-box/suggestions.ts": { shows: "counts and shares" },
  "features/course/course-instructors/course-instructors.astro": {
    shows: "counts and shares",
  },
  "features/course/course-instructors/instructor-tiles.ts": {
    shows: "counts and shares",
  },
  "features/course/course-filters/course-filters.astro": {
    shows: "the opened GPA",
  },
};

/** Known gaps, each tracked by an issue. This list only shrinks. */
const knownGaps: Readonly<Record<string, string>> = {};

function sourceFiles(): string[] {
  return readdirSync(srcDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter(
      (file) =>
        /\.(astro|ts|tsx)$/.test(file) &&
        !/\.(test|spec|stories)\.[^/]+$/.test(file) &&
        !file.startsWith("gen/") &&
        !file.startsWith("i18n/locales/"),
    );
}

describe("GPA provenance", () => {
  const formatting = sourceFiles().filter((file) =>
    formatsGpa.test(readFileSync(`${srcDir}${file}`, "utf8")),
  );

  it("formats a GPA only in modules that cite it", () => {
    const uncited = formatting.filter(
      (file) =>
        !(file in cites) && !(file in citedByPage) && !(file in knownGaps),
    );
    expect(
      uncited,
      "Render a GPA with ui/gpa-value/gpa-value.astro, or list the module in cites with how it links its sources",
    ).toEqual([]);
  });

  it("drops a known gap once it is fixed", () => {
    const fixed = Object.keys(knownGaps).filter(
      (file) => !formatting.includes(file),
    );
    expect(fixed, "Remove fixed modules from knownGaps").toEqual([]);
  });

  it("keeps GPAs out of list rows cited through their page", () => {
    const rowsWithGpa = Object.entries(citedByPage)
      .filter(([, { shows }]) => shows === "counts and shares")
      .map(([file]) => file)
      .filter((file) => formatting.includes(file));
    expect(
      rowsWithGpa,
      "A list row links to its page's cited GPA; it shows counts and shares, not a GPA",
    ).toEqual([]);
  });

  it("names only modules that exist", () => {
    const files = sourceFiles();
    const missing = [
      ...Object.keys(cites),
      ...Object.keys(citedByPage),
      ...Object.keys(knownGaps),
    ].filter((file) => !files.includes(file));
    expect(missing, "Remove deleted modules from these lists").toEqual([]);
  });
});
