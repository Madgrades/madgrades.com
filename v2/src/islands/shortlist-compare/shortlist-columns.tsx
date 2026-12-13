import type { CSSProperties } from "preact";
import {
  mostCommonGrade,
  type Offering,
} from "../../domain/course/course-cues.ts";
import { gpaGrades, sharesOf } from "../../domain/grades/grades.ts";
import { type ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import type { FootnoteRef } from "../../domain/share/footnote-mark.ts";
import { ShortlistDagger } from "./shortlist-footnotes.tsx";
import { ShortlistBookmarkButton } from "./shortlist-bookmark-button.tsx";
import type { ShortlistCompareLabels } from "./shortlist-compare.tsx";
import { fillTemplate } from "../../i18n/fill-template.ts";
import {
  formatCompactCount,
  formatShortGpa,
  formatWholePercent,
} from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";

export interface ShortlistColumnsProps {
  readonly courses: readonly ShortlistCourse[];
  readonly sharedMax: number;
  readonly ticks: readonly number[];
  readonly locale: Locale;
  readonly labels: ShortlistCompareLabels;
  readonly isSharedView: boolean;
  readonly savedCodes: ReadonlySet<string>;
  readonly isSavedFull: boolean;
  /** Each graded course's dagger target among the shortlist's footnotes. */
  readonly footnoteRefs: ReadonlyMap<string, FootnoteRef>;
  readonly onToggleSave: (code: string) => void;
  readonly onRemove: (code: string) => void;
}

function offeringLabel(
  offering: Offering,
  labels: ShortlistCompareLabels,
): string {
  switch (offering) {
    case "every-term":
      return labels.everyTerm;
    case "fall":
      return labels.fallOnly;
    case "spring":
      return labels.springOnly;
    case "summer":
      return labels.summerOnly;
    case "occasionally":
      return labels.occasionally;
  }
}

function formatLevel(level: number, labels: ShortlistCompareLabels): string {
  return level < 100
    ? labels.levelUnder100
    : fillTemplate(labels.levelBand, { level: String(level) });
}

function CompactGradeChart({
  course,
  sharedMax,
  ticks,
  locale,
  labels,
}: {
  readonly course: ShortlistCourse;
  readonly sharedMax: number;
  readonly ticks: readonly number[];
  readonly locale: Locale;
  readonly labels: ShortlistCompareLabels;
}) {
  if (course.grades.kind !== "graded") {
    return <span className="shortlist-muted">{labels.noGrades}</span>;
  }
  const shares = sharesOf(course.grades.counts);
  const topGrade = mostCommonGrade(course.grades);
  const summary = shares
    .map((entry) => `${entry.grade} ${formatWholePercent(entry.share, locale)}`)
    .join(", ");

  return (
    <div className="shortlist-compact-chart" role="img" aria-label={summary}>
      <div className="shortlist-compact-plot" aria-hidden="true">
        <div className="shortlist-compact-gridlines">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="shortlist-gridline"
              style={{ bottom: `${String((tick / sharedMax) * 100)}%` }}
            />
          ))}
        </div>
        <div className="shortlist-compact-bars">
          {gpaGrades.map((grade, index) => {
            const entry = shares[index] ?? { grade, count: 0, share: 0 };
            const heightPct =
              entry.count === 0
                ? 0
                : Math.max(
                    2,
                    Math.round(((entry.share * 100) / sharedMax) * 1000) / 10,
                  );
            const isPeak = entry.count > 0 && grade === topGrade;
            return (
              <div className="shortlist-compact-bar-col" key={grade}>
                <div className="shortlist-compact-track-wrap">
                  <div className="shortlist-compact-track">
                    <span
                      className={
                        isPeak
                          ? "shortlist-compact-pct peak"
                          : "shortlist-compact-pct"
                      }
                      style={{ bottom: `${String(heightPct)}%` }}
                    >
                      {formatWholePercent(entry.share, locale)}
                    </span>
                    <div
                      className={
                        isPeak ? "shortlist-bar peak" : "shortlist-bar"
                      }
                      style={{ height: `${String(heightPct)}%` }}
                    />
                  </div>
                </div>
                <span
                  className={
                    isPeak
                      ? "shortlist-compact-grade peak"
                      : "shortlist-compact-grade"
                  }
                >
                  {grade}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type MetricIconName =
  "award" | "chart" | "hash" | "users" | "calendar" | "layers";

function MetricRowIcon({ name }: { readonly name: MetricIconName }) {
  return (
    <svg
      className="shortlist-row-icon"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "award" && (
        <>
          <circle cx="12" cy="9" r="5" />
          <path d="M9 13.5 8 21l4-2 4 2-1-7.5" />
        </>
      )}
      {name === "chart" && (
        <path d="M3 3v18h18M8 17v-5M12 17V8M16 17v-8M20 17v-3" />
      )}
      {name === "hash" && <path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16" />}
      {name === "users" && (
        <>
          <circle cx="12" cy="8" r="3" fill="currentColor" />
          <circle cx="5" cy="10" r="2" fill="currentColor" />
          <circle cx="19" cy="10" r="2" fill="currentColor" />
          <path
            d="M6 20a6 6 0 0 1 12 0zM1 19a4 4 0 0 1 5-4M23 19a4 4 0 0 0-5-4"
            fill="currentColor"
          />
        </>
      )}
      {name === "calendar" && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </>
      )}
      {name === "layers" && (
        <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
      )}
    </svg>
  );
}

/** Side-by-side spec-sheet comparison table: courses as columns, aligned specs as rows. */
export function ShortlistColumnsTable({
  courses,
  sharedMax,
  ticks,
  locale,
  labels,
  isSharedView,
  savedCodes,
  isSavedFull,
  footnoteRefs,
  onToggleSave,
  onRemove,
}: ShortlistColumnsProps) {
  const colsAttr = courses.length <= 2 ? String(courses.length) : "3+";
  const tableStyle = {
    "--course-count": String(courses.length),
  } as CSSProperties;

  return (
    <div className="shortlist-table-scroll">
      <table
        className="shortlist-table"
        data-cols={colsAttr}
        style={tableStyle}
      >
        <thead>
          <tr className="shortlist-head-row">
            <th className="shortlist-corner" aria-hidden="true" />
            {courses.map((course) => (
              <th
                scope="col"
                key={course.code}
                className="shortlist-col shortlist-col-head"
              >
                <div className="shortlist-col-head-top">
                  <div className="shortlist-codes course-code">
                    {course.listings.map((listing) => (
                      <span key={listing}>{listing}</span>
                    ))}
                  </div>
                  <div className="shortlist-col-head-actions">
                    {isSharedView && (
                      <ShortlistBookmarkButton
                        code={course.code}
                        courseTitle={course.title}
                        isSaved={savedCodes.has(course.code)}
                        isFull={isSavedFull}
                        labels={labels}
                        onToggle={onToggleSave}
                        compact
                      />
                    )}
                    <button
                      type="button"
                      className="shortlist-remove-icon"
                      aria-label={fillTemplate(labels.removeAria, {
                        course: course.title,
                      })}
                      title={labels.remove}
                      onClick={() => {
                        onRemove(course.code);
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                </div>
                <a className="shortlist-col-title" href={course.href}>
                  {course.title}
                </a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="shortlist-spec-row shortlist-spec-row-gpa">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="award" />
                <span>{labels.gpaLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td key={course.code} className="shortlist-spec-cell">
                {course.gpa !== undefined ? (
                  <div className="shortlist-gpa-cell">
                    <span className="shortlist-gpa-val-row">
                      <span className="numeral shortlist-gpa-val">
                        {formatShortGpa(course.gpa, locale)}
                      </span>
                      {labels.footnotes !== undefined && (
                        <ShortlistDagger
                          footnote={footnoteRefs.get(course.code)}
                          ariaLabel={fillTemplate(labels.footnotes.daggerAria, {
                            course: course.title,
                          })}
                        />
                      )}
                    </span>
                    {course.gpaPlace !== undefined && (
                      <span className="shortlist-gpa-scale">
                        {course.gpaPlace}
                      </span>
                    )}
                    {course.range !== undefined && (
                      <span className="shortlist-gpa-span">{course.range}</span>
                    )}
                    {course.timeframeFallback !== undefined && (
                      <span className="shortlist-fallback-notice" role="status">
                        {course.timeframeFallback}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="shortlist-muted">{labels.noGrades}</span>
                )}
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row shortlist-spec-row-chart">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="chart" />
                <span>{labels.gradesRowLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td key={course.code} className="shortlist-spec-cell">
                <CompactGradeChart
                  course={course}
                  sharedMax={sharedMax}
                  ticks={ticks}
                  locale={locale}
                  labels={labels}
                />
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="hash" />
                <span>{labels.totalGradesLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td
                key={course.code}
                className="shortlist-spec-cell shortlist-spec-val"
              >
                {course.totalGraded > 0
                  ? formatCompactCount(course.totalGraded, locale)
                  : "-"}
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="users" />
                <span>{labels.studentsPerYearLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td
                key={course.code}
                className="shortlist-spec-cell shortlist-spec-val"
              >
                {course.gradedPerYear > 0
                  ? fillTemplate(labels.perYearCompact, {
                      count: formatCompactCount(course.gradedPerYear, locale),
                    })
                  : "-"}
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="calendar" />
                <span>{labels.whenOfferedLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td
                key={course.code}
                className="shortlist-spec-cell shortlist-spec-val"
              >
                {course.offering !== undefined
                  ? offeringLabel(course.offering, labels)
                  : "-"}
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="calendar" />
                <span>{labels.lastTaughtLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td
                key={course.code}
                className="shortlist-spec-cell shortlist-spec-val"
              >
                {course.lastTaught ?? "-"}
              </td>
            ))}
          </tr>

          <tr className="shortlist-spec-row">
            <th scope="row" className="shortlist-row-label">
              <span className="shortlist-row-label-text">
                <MetricRowIcon name="layers" />
                <span>{labels.levelLabel}</span>
              </span>
            </th>
            {courses.map((course) => (
              <td
                key={course.code}
                className="shortlist-spec-cell shortlist-spec-val"
              >
                {course.level !== undefined
                  ? formatLevel(course.level, labels)
                  : "-"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
