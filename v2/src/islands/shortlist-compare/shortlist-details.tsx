// The cells of the shortlist's course-detail rows that both views show, so
// the columns table and the cards say the same thing the same way.
import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";

/** The words the detail cells need, from the shortlist's labels. */
export interface ShortlistDetailLabels {
  /** Contains `{level}` placeholder. */
  readonly levelBand: string;
  readonly levelUnder100: string;
  readonly levelUnknown: string;
  /** Contains `{label}` and `{value}` placeholders. */
  readonly genEdItem: string;
  readonly genEdNone: string;
}

/**
 * A muted dash for a course without the row's data, with words for a
 * screen reader, so a cell is never blank.
 */
export function NoData({ label }: { readonly label: string }) {
  return (
    <span className="shortlist-muted">
      <span aria-hidden="true">—</span>
      <span className="visually-hidden">{label}</span>
    </span>
  );
}

function formatLevel(level: number, labels: ShortlistDetailLabels): string {
  return level < 100
    ? labels.levelUnder100
    : fillTemplate(labels.levelBand, { level: String(level) });
}

/** The course number's level, with the catalog's word for it under it. */
export function LevelCell({
  course,
  labels,
}: {
  readonly course: ShortlistCourse;
  readonly labels: ShortlistDetailLabels;
}) {
  if (course.level === undefined && course.catalogLevel === undefined) {
    return <NoData label={labels.levelUnknown} />;
  }
  return (
    <span className="shortlist-detail-stack">
      {course.level !== undefined && (
        <span>{formatLevel(course.level, labels)}</span>
      )}
      {course.catalogLevel !== undefined && (
        <span className="shortlist-detail-sub">{course.catalogLevel}</span>
      )}
    </span>
  );
}

/** Each Gen Ed and breadth label on its own line, linked to its courses. */
export function GenEdCell({
  course,
  labels,
}: {
  readonly course: ShortlistCourse;
  readonly labels: ShortlistDetailLabels;
}) {
  if (course.genEd === undefined) {
    return <NoData label={labels.genEdNone} />;
  }
  return (
    <span className="shortlist-detail-stack">
      {course.genEd.map((item, index) => {
        const text = fillTemplate(labels.genEdItem, {
          label: item.label,
          value: item.value,
        });
        return item.href === undefined ? (
          <span key={index}>{text}</span>
        ) : (
          <a key={index} className="course-tag-list" href={item.href}>
            {text}
          </a>
        );
      })}
    </span>
  );
}
