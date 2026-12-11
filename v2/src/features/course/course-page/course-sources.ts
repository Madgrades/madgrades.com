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
import type { SourcesBlock } from "../../../ui/sources-calculation/sources-block.ts";

/** Where each † on the course page leads in "Sources & calculation". */
export const sourcesAnchors = {
  disclosure: "sources",
  selection: "sources-selection",
  cumulative: "sources-cumulative",
} as const;

/** One GPA the page shows: its label, grades and per-term series. */
interface ShownGpa {
  readonly label: string | undefined;
  readonly range: string | undefined;
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  readonly series: readonly GpaPoint[];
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
}): readonly SourcesBlock[] {
  const { selection, cumulative, bounds, sources } = input;
  const cumulativeBlock: SourcesBlock = {
    grades: cumulative.grades,
    nonLetter: cumulative.nonLetter,
    scopeLabel: cumulative.label,
    range: cumulative.range,
    citations: seriesCitations(cumulative.series, bounds, sources),
  };
  if (selection === undefined) {
    return [cumulativeBlock];
  }
  const selectionCitations =
    selection.term === undefined
      ? seriesCitations(
          selection.series.filter((point) => point.kind === "graded"),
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
  return [
    {
      anchorId: sourcesAnchors.selection,
      grades: selection.grades,
      nonLetter: selection.nonLetter,
      scopeLabel: selection.label,
      range: selection.range,
      citations: selectionCitations,
    },
    { ...cumulativeBlock, anchorId: sourcesAnchors.cumulative },
  ];
}

/** A series' terms in the time range, each cited with its own GPA. */
function seriesCitations(
  series: readonly GpaPoint[],
  bounds: TermBounds | undefined,
  sources: ReadonlyMap<number, TermSource>,
) {
  const aligned = alignGpa([series]);
  return buildTermCitations({
    terms: aligned.terms.flatMap((term, index) =>
      isTermInBounds(term.code, bounds)
        ? [
            {
              termCode: term.code,
              termLabel: termName(term),
              gpa: aligned.values[0]?.[index],
            },
          ]
        : [],
    ),
    sources,
    reportable: true,
  });
}
