import { alignGpa } from "../../../domain/course/compare-gpa.ts";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import { buildTermCitations } from "../../../domain/course/term-citations.ts";
import type { TermSource } from "../../../domain/course/term-source.ts";
import { gpaOf, type Grades } from "../../../domain/grades/grades.ts";
import type { NonLetterGrades } from "../../../domain/grades/non-letter-grades.ts";
import type { Term } from "../../../domain/terms/term.ts";
import {
  isTermInBounds,
  type TermBounds,
} from "../../../domain/terms/timeframe.ts";
import { termName } from "../../../i18n/term-name.ts";
import {
  footnoteMarks,
  type FootnoteMark,
  type FootnoteRef,
} from "../../../domain/share/footnote-mark.ts";
import type { SourcesBlock } from "../../../ui/sources-calculation/sources-block.ts";

/** Where each † on the course page leads in "Sources & calculation". */
export const sourcesAnchors = {
  disclosure: "sources",
  selection: "sources-selection",
  cumulative: "sources-cumulative",
  compared: ["sources-course-1", "sources-course-2"],
  campus: "sources-campus",
} as const;

/**
 * Each course page dagger's footnote: a filtered GPA (or the first compared
 * course) is †, the whole course's beside it (or the second course) is ‡.
 */
export const sourcesFootnotes = {
  disclosure: { href: `#${sourcesAnchors.disclosure}`, mark: "†" },
  selection: { href: `#${sourcesAnchors.selection}`, mark: "†" },
  cumulative: { href: `#${sourcesAnchors.cumulative}`, mark: "‡" },
  compared: [
    { href: `#${sourcesAnchors.compared[0]}`, mark: "†" },
    { href: `#${sourcesAnchors.compared[1]}`, mark: "‡" },
  ],
} as const satisfies Record<string, FootnoteRef | readonly FootnoteRef[]>;

/** The course page's daggers, each with its own mark. */
export interface CourseFootnotes {
  readonly disclosure: FootnoteRef;
  readonly selection: FootnoteRef;
  readonly cumulative: FootnoteRef;
  /** The GPA trend caption's campus figure, when the page shows one. */
  readonly campus: FootnoteRef | undefined;
}

/**
 * The course page's marks. Without the trend's campus footnote they are
 * `sourcesFootnotes`'; with it the page has one more footnote, so the marks
 * are handed out again in page order (`footnoteMarks`): † and ‡ unfiltered,
 * †1 to †3 with a filter.
 */
export function courseFootnotes(options: {
  readonly comparing: boolean;
  readonly campus: boolean;
}): CourseFootnotes {
  const { comparing, campus } = options;
  if (!campus) {
    return { ...sourcesFootnotes, campus: undefined };
  }
  const marks = footnoteMarks(comparing ? 3 : 2);
  const at = (index: number): FootnoteMark => marks[index] ?? "†";
  return {
    disclosure: { ...sourcesFootnotes.disclosure, mark: at(0) },
    selection: { ...sourcesFootnotes.selection, mark: at(0) },
    cumulative: { ...sourcesFootnotes.cumulative, mark: at(1) },
    campus: { href: `#${sourcesAnchors.campus}`, mark: at(marks.length - 1) },
  };
}

/** One GPA the page shows: its label, grades and per-term series. */
export interface ShownGpa {
  readonly label: string | undefined;
  readonly range: string | undefined;
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  readonly series: readonly GpaPoint[];
  /**
   * Terms in scope with only non-letter grades, cited beside the GPA's terms
   * so every count on the page has its report; absent where unknown.
   */
  readonly nonLetterTerms?: readonly Term[] | undefined;
}

/**
 * The calculations "Sources & calculation" shows: the course's alone when
 * nothing is filtered, otherwise the selection's (the headline GPA) and then
 * the whole course's, so every GPA on the page is explained by the grades
 * and Registrar reports that produced it.
 */
export function courseSourcesBlocks(input: {
  /** The filtered selection, when one is active and has A to F grades. */
  readonly selection:
    (ShownGpa & { readonly term: Term | undefined }) | undefined;
  readonly cumulative: ShownGpa;
  readonly bounds: TermBounds | undefined;
  readonly sources: ReadonlyMap<number, TermSource>;
  /** The page's marks; `sourcesFootnotes` when absent. */
  readonly footnotes?: CourseFootnotes | undefined;
}): readonly SourcesBlock[] {
  const { selection, cumulative, bounds, sources } = input;
  const footnotes = input.footnotes ?? sourcesFootnotes;
  const cumulativeBlock: SourcesBlock = {
    mark: footnotes.disclosure.mark,
    grades: cumulative.grades,
    nonLetter: cumulative.nonLetter,
    scopeLabel: cumulative.label,
    range: cumulative.range,
    citations: seriesCitations(
      cumulative.series,
      cumulative.nonLetterTerms,
      bounds,
      sources,
    ),
  };
  if (selection === undefined) {
    return [cumulativeBlock];
  }
  return [
    selectionSourcesBlock({
      selection,
      anchorId: sourcesAnchors.selection,
      mark: footnotes.selection.mark,
      bounds,
      sources,
    }),
    {
      ...cumulativeBlock,
      anchorId: sourcesAnchors.cumulative,
      mark: footnotes.cumulative.mark,
    },
  ];
}

/**
 * The calculation of a filtered selection's GPA: its graded terms in the time
 * range, or only the chosen term for a term filter, each cited with its GPA.
 */
export function selectionSourcesBlock(input: {
  readonly selection: ShownGpa & { readonly term: Term | undefined };
  readonly anchorId: string;
  readonly mark: FootnoteMark;
  readonly bounds: TermBounds | undefined;
  readonly sources: ReadonlyMap<number, TermSource>;
}): SourcesBlock {
  const { selection, anchorId, mark, bounds, sources } = input;
  const citations =
    selection.term === undefined
      ? seriesCitations(
          selection.series.filter((point) => point.kind === "graded"),
          selection.nonLetterTerms,
          bounds,
          sources,
        )
      : buildTermCitations({
          terms: [
            {
              termCode: selection.term.code,
              termLabel: termName(selection.term),
              gpa:
                selection.grades.kind === "graded"
                  ? gpaOf(selection.grades.counts)
                  : undefined,
            },
          ],
          sources,
          reportable: true,
        });
  return {
    anchorId,
    mark,
    grades: selection.grades,
    nonLetter: selection.nonLetter,
    scopeLabel: selection.label,
    range: selection.range,
    citations,
  };
}

/**
 * A series' terms in the time range, each cited with its own GPA, and the
 * terms with only non-letter grades, cited without one.
 */
function seriesCitations(
  series: readonly GpaPoint[],
  nonLetterTerms: readonly Term[] | undefined,
  bounds: TermBounds | undefined,
  sources: ReadonlyMap<number, TermSource>,
) {
  const aligned = alignGpa([series]);
  return buildTermCitations({
    terms: [
      ...aligned.terms.map((term, index) => ({
        term,
        gpa: aligned.values[0]?.[index],
      })),
      ...(nonLetterTerms ?? []).map((term) => ({ term, gpa: undefined })),
    ].flatMap(({ term, gpa }) =>
      isTermInBounds(term.code, bounds)
        ? [{ termCode: term.code, termLabel: termName(term), gpa }]
        : [],
    ),
    sources,
    reportable: true,
  });
}
