import { buildGpaMath } from "../../domain/grades/gpa-math.ts";
import {
  shortlistCourseSourcesHref,
  type ShortlistCourse,
} from "../../domain/shortlist/shortlist.ts";
import type { Timeframe } from "../../domain/terms/timeframe.ts";
import {
  footnoteMarks,
  type FootnoteRef,
} from "../../domain/share/footnote-mark.ts";
import { footnoteEquationHtml } from "./shortlist-format.ts";
import type { Locale } from "../../i18n/locale.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";
import "./shortlist-footnotes.css";

export interface ShortlistFootnoteLabels {
  /** The dagger's accessible name, with `{course}`. */
  readonly daggerAria: string;
  readonly heading: string;
  /** A footnote's heading, with `{scope}`: the course and its range. */
  readonly gpaHeading: string;
  /** The link to the course page's per-term reports, with `{course}`. */
  readonly reports: string;
  /** The equation's screen-reader description, with `{terms}`, `{total}` and `{gpa}`. */
  readonly equationAria: string;
}

/**
 * Each shortlisted GPA's dagger: a footnote at the bottom of the shortlist,
 * with its own mark (docs/DESIGN.md, Footnotes). Courses without a GPA have
 * no dagger.
 */
export function shortlistFootnoteRefs(
  courses: readonly ShortlistCourse[],
): ReadonlyMap<string, FootnoteRef> {
  const graded = courses.filter((course) => course.grades.kind === "graded");
  const marks = footnoteMarks(graded.length);
  return new Map(
    graded.flatMap((course, index) => {
      const mark = marks[index];
      return mark === undefined
        ? []
        : // eslint-disable-next-line lingui/no-unlocalized-strings
          [[course.code, { href: `#sources-${course.code}`, mark }] as const];
    }),
  );
}

/** A shortlisted GPA's dagger, linking to its footnote below. */
export function ShortlistDagger({
  footnote,
  ariaLabel,
}: {
  readonly footnote: FootnoteRef | undefined;
  readonly ariaLabel: string;
}) {
  return footnote === undefined ? null : (
    <sup className="shortlist-gpa-sup">
      <a
        className="shortlist-gpa-footnote"
        href={footnote.href}
        aria-label={`${footnote.mark} ${ariaLabel}`}
      >
        {footnote.mark}
      </a>
    </sup>
  );
}

interface Props {
  readonly courses: readonly ShortlistCourse[];
  readonly refs: ReadonlyMap<string, FootnoteRef>;
  readonly labels: ShortlistFootnoteLabels;
  readonly locale: Locale;
  readonly timeframe?: Timeframe | undefined;
}

/**
 * The shortlist's footnotes: for each GPA, its mark and name, the weighted
 * calculation from its A to F counts, and a link to the course page's list
 * of the Registrar reports it sums.
 */
export function ShortlistFootnotes({
  courses,
  refs,
  labels,
  locale,
  timeframe,
}: Props) {
  const entries = courses.flatMap((course) => {
    const ref = refs.get(course.code);
    return ref === undefined || course.grades.kind !== "graded"
      ? []
      : [
          {
            course,
            ref,
            equation: footnoteEquationHtml(
              buildGpaMath(course.grades.counts),
              locale,
              labels.equationAria,
            ),
          },
        ];
  });
  if (entries.length === 0) {
    return null;
  }
  return (
    <section
      className="shortlist-footnotes"
      aria-labelledby="shortlist-sources"
    >
      <h2 id="shortlist-sources" className="shortlist-footnotes-heading">
        {labels.heading}
      </h2>
      <ol className="shortlist-footnotes-list">
        {entries.map(({ course, ref, equation }) => {
          const scope =
            course.range === undefined
              ? course.title
              : `${course.title}, ${course.range}`;
          return (
            <li
              key={course.code}
              id={ref.href.slice(1)}
              className="shortlist-footnote"
              data-footnote
              tabIndex={-1}
            >
              <h3 className="shortlist-footnote-heading">
                <span data-footnote-mark>{ref.mark}</span>{" "}
                {fillTemplate(labels.gpaHeading, { scope })}
              </h3>
              <div
                className="shortlist-footnote-math"
                // The shared MathML equation (ui/gpa-equation), escaped there.
                dangerouslySetInnerHTML={{ __html: equation }}
              />
              <a
                className="shortlist-footnote-reports"
                href={shortlistCourseSourcesHref(
                  course.href,
                  timeframe,
                  course.timeframeFallback !== undefined,
                )}
              >
                {fillTemplate(labels.reports, { course: course.title })}
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
