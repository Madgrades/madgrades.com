import { CloseButton } from "../close-button/close-button.tsx";
import "../../ui/primitives/close-button/close-button.css";
import type { ComponentChildren, CSSProperties } from "preact";
import { offeringLabel } from "../../domain/course/course-cues.ts";
import { sharesOf } from "../../domain/grades/grades.ts";
import {
  ShortlistGridlines,
  shortlistGradeBars,
  type ShortlistChartProps,
} from "./shortlist-grade-bars.tsx";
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
import {
  awardShape,
  calendarShape,
  chartShape,
  hashShape,
  layersShape,
  tagShape,
  usersShape,
} from "../../ui/primitives/icon/icon-shapes.ts";
import { GenEdCell, LevelCell, NoData } from "./shortlist-details.tsx";
import { Icon } from "../icon/icon.tsx";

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

function CompactGradeChart({
  course,
  sharedMax,
  ticks,
  locale,
  labels,
}: ShortlistChartProps) {
  if (course.grades.kind !== "graded") {
    return <span className="shortlist-muted">{labels.noGrades}</span>;
  }
  const shares = sharesOf(course.grades.counts);
  const summary = shares
    .map((entry) => `${entry.grade} ${formatWholePercent(entry.share, locale)}`)
    .join(", ");

  return (
    <div className="shortlist-compact-chart" role="img" aria-label={summary}>
      <div className="shortlist-compact-plot" aria-hidden="true">
        <ShortlistGridlines
          className="shortlist-compact-gridlines"
          ticks={ticks}
          sharedMax={sharedMax}
        />
        <div className="shortlist-compact-bars">
          {shortlistGradeBars(shares, sharedMax).map((entry) => (
            <div className="shortlist-compact-bar-col" key={entry.grade}>
              <div className="shortlist-compact-track-wrap">
                <div className="shortlist-compact-track">
                  <span
                    className="shortlist-compact-pct"
                    style={{ bottom: `${String(entry.heightPct)}%` }}
                  >
                    {formatWholePercent(entry.share, locale)}
                  </span>
                  <div
                    className="shortlist-bar"
                    style={{ height: `${String(entry.heightPct)}%` }}
                  />
                </div>
              </div>
              <span className="shortlist-compact-grade">{entry.grade}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type MetricIconName =
  "award" | "chart" | "hash" | "users" | "calendar" | "layers" | "tag";

const metricShapes: Readonly<Record<MetricIconName, string>> = {
  award: awardShape,
  chart: chartShape,
  hash: hashShape,
  users: usersShape,
  calendar: calendarShape,
  layers: layersShape,
  tag: tagShape,
};

function MetricRowIcon({ name }: { readonly name: MetricIconName }) {
  return (
    <Icon shape={metricShapes[name]} size={13} className="shortlist-row-icon" />
  );
}

/** One spec as a table row: its icon and name, then each course's value. */
function SpecRow({
  icon,
  label,
  courses,
  className,
  plain = false,
  cell,
}: {
  readonly icon: ComponentChildren;
  readonly label: string;
  readonly courses: readonly ShortlistCourse[];
  /** Added to the row's class, such as the GPA row's. */
  readonly className?: string;
  /** Leaves the cell unstyled, for rows that lay out their own value. */
  readonly plain?: boolean;
  readonly cell: (course: ShortlistCourse) => ComponentChildren;
}) {
  return (
    <tr
      className={
        className === undefined
          ? "shortlist-spec-row"
          : `shortlist-spec-row ${className}`
      }
    >
      <th scope="row" className="shortlist-row-label">
        <span className="shortlist-row-label-text">
          {icon}
          <span>{label}</span>
        </span>
      </th>
      {courses.map((course) => (
        <td
          key={course.code}
          className={
            plain
              ? "shortlist-spec-cell"
              : "shortlist-spec-cell shortlist-spec-val"
          }
        >
          {cell(course)}
        </td>
      ))}
    </tr>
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
                    <CloseButton
                      size="field"
                      className="shortlist-remove-icon"
                      label={fillTemplate(labels.removeAria, {
                        course: course.title,
                      })}
                      title={labels.remove}
                      onClick={() => {
                        onRemove(course.code);
                      }}
                    />
                  </div>
                  <div className="shortlist-codes course-code">
                    {course.listings.map((listing) => (
                      <span key={listing}>{listing}</span>
                    ))}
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
          <SpecRow
            icon={<MetricRowIcon name="award" />}
            label={labels.gpaLabel}
            courses={courses}
            className="shortlist-spec-row-gpa"
            plain
            cell={(course) =>
              course.gpa !== undefined ? (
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
              )
            }
          />

          <SpecRow
            icon={<MetricRowIcon name="chart" />}
            label={labels.gradesRowLabel}
            courses={courses}
            className="shortlist-spec-row-chart"
            plain
            cell={(course) => (
              <CompactGradeChart
                course={course}
                sharedMax={sharedMax}
                ticks={ticks}
                locale={locale}
                labels={labels}
              />
            )}
          />

          <SpecRow
            icon={<MetricRowIcon name="hash" />}
            label={labels.totalGradesLabel}
            courses={courses}
            cell={(course) =>
              course.totalGraded > 0 ? (
                formatCompactCount(course.totalGraded, locale)
              ) : (
                <NoData label={labels.noGradesReported} />
              )
            }
          />

          <SpecRow
            icon={<MetricRowIcon name="users" />}
            label={labels.studentsPerYearLabel}
            courses={courses}
            cell={(course) =>
              course.gradedPerYear > 0 ? (
                fillTemplate(labels.perYearCompact, {
                  count: formatCompactCount(course.gradedPerYear, locale),
                })
              ) : (
                <NoData label={labels.noGradesReported} />
              )
            }
          />

          <SpecRow
            icon={<MetricRowIcon name="calendar" />}
            label={labels.whenOfferedLabel}
            courses={courses}
            cell={(course) =>
              course.offering !== undefined ? (
                offeringLabel(course.offering, labels)
              ) : (
                <NoData label={labels.offeringUnknown} />
              )
            }
          />

          <SpecRow
            icon={<MetricRowIcon name="calendar" />}
            label={labels.lastTaughtLabel}
            courses={courses}
            cell={(course) =>
              course.lastTaught ?? <NoData label={labels.noGradesReported} />
            }
          />

          <SpecRow
            icon={<MetricRowIcon name="layers" />}
            label={labels.levelLabel}
            courses={courses}
            cell={(course) => <LevelCell course={course} labels={labels} />}
          />

          {courses.some((course) => course.genEd !== undefined) && (
            <SpecRow
              icon={<MetricRowIcon name="tag" />}
              label={labels.genEdLabel}
              courses={courses}
              cell={(course) => <GenEdCell course={course} labels={labels} />}
            />
          )}
        </tbody>
      </table>
    </div>
  );
}
