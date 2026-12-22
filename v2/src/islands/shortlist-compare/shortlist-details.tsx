// The cells of the shortlist's course-detail rows that both views show, so
// the columns table and the cards say the same thing the same way.
import { darsUrl, guideCoursesUrl } from "../../domain/course/course-tags.ts";
import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";
import { richParts } from "../../i18n/rich-text.ts";
import { externalShape } from "../../ui/primitives/icon/icon-shapes.ts";
import { Icon } from "../icon/icon.tsx";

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

/** The words the catalog disclaimer and Guide source line need. */
export interface ShortlistCatalogAttributionLabels {
  /** Rich-text sentence with `<0>` (Guide) and `<1>` (DARS) links. */
  readonly disclaimer: string;
  /** Introduces the source links, such as "Source:". */
  readonly sourceLabel: string;
  /** Contains `{course}` and `{source}` placeholders for multi-course lines. */
  readonly sourceItem: string;
  /** Tooltip on archived Guide PDF links. */
  readonly archivedCopyTitle: string;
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

/**
 * The catalog disclaimer and Guide PDF citations under the shortlist whenever
 * any course shows catalog tags, matching the course page's Course details.
 */
export function ShortlistCatalogAttribution({
  courses,
  labels,
}: {
  readonly courses: readonly ShortlistCourse[];
  readonly labels: ShortlistCatalogAttributionLabels;
}) {
  const cited = courses.flatMap((course) =>
    course.catalogSource === undefined
      ? []
      : [{ course, source: course.catalogSource }],
  );
  if (cited.length === 0) {
    return null;
  }
  const disclaimerLinks = [guideCoursesUrl, darsUrl] as const;
  return (
    <div className="shortlist-catalog-source" data-catalog-tags>
      <p className="shortlist-catalog-note">
        {richParts(labels.disclaimer).map((part, index) => {
          if (part.kind === "text") {
            return part.text;
          }
          const href = disclaimerLinks[part.index];
          return href === undefined ? (
            part.text
          ) : (
            <a
              key={index}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {part.text}
            </a>
          );
        })}
      </p>
      <p className="shortlist-catalog-citations">
        <span className="shortlist-catalog-label">{labels.sourceLabel} </span>
        {cited.map(({ course, source }, index) => {
          const label =
            cited.length === 1
              ? source.label
              : fillTemplate(labels.sourceItem, {
                  course: course.listings[0] ?? course.title,
                  source: source.label,
                });
          return (
            <span className="shortlist-catalog-item" key={course.code}>
              {index > 0 && (
                <span className="shortlist-catalog-sep" aria-hidden="true">
                  {" · "}
                </span>
              )}
              <a
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
                title={labels.archivedCopyTitle}
              >
                <span>{label}</span>
                {"\u2060"}
                <Icon
                  shape={externalShape}
                  size={11}
                  className="shortlist-catalog-ext"
                />
              </a>
            </span>
          );
        })}
      </p>
    </div>
  );
}
