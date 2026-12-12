import {
  type DesignationList,
  type DesignationTexts,
  designationLabel,
} from "../../domain/course/course-tags.ts";
import { designationListPath } from "../../domain/url/entity-path.ts";
import { fillCount } from "./suggestions.ts";

/** The text of the catalog designation group, translated on the server. */
export interface DesignationLabels {
  /** The group's heading. */
  readonly designations: string;
  /** `{category}` and `{value}`, such as "{category}: {value}". */
  readonly designationName: string;
  /** The plain words a course page's rows use for each category. */
  readonly designationTexts: DesignationTexts;
  readonly designationOneCourse: string;
  /** `{count}` courses. */
  readonly designationCourses: string;
}

interface Props {
  /** The listbox's id prefix: each option's id is `${id}-option-${index}`. */
  readonly id: string;
  readonly designations: readonly DesignationList[];
  /** The first option's index in the whole list, for ids and the arrows. */
  readonly start: number;
  readonly active: number;
  readonly labels: DesignationLabels;
  readonly hover: (index: number) => (event: PointerEvent) => void;
}

/**
 * A designation by the plain label its course page row uses, such as
 * "Gen Ed: Social & Behavioral Science" for Core GenEd.
 */
export function designationName(
  designation: DesignationList,
  labels: DesignationLabels,
): string {
  const { label, value } = designationLabel(
    designation,
    labels.designationTexts,
  );
  return labels.designationName
    .replace(/\{category\}/, () => label)
    .replace(/\{value\}/, () => value);
}

function words(text: string): readonly string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== "");
}

/**
 * Whether the lists lead the suggestions, above the courses: every word
 * typed is a whole word of one list's category, plain label or value, as
 * in "gen ed social" or "comm b". A partial word ("gen ed soc") is a weak
 * match, so the lists stay after the courses.
 */
export function designationsLead(
  query: string,
  designations: readonly DesignationList[],
  texts: DesignationTexts,
): boolean {
  const typed = words(query);
  return (
    typed.length > 0 &&
    designations.some((designation) => {
      const { label, value } = designationLabel(designation, texts);
      const own = new Set(
        words(`${designation.category} ${label} ${value} ${designation.value}`),
      );
      return typed.every((word) => own.has(word));
    })
  );
}

/**
 * The search box's group of catalog designation lists (Labs,
 * `catalog-tags`): one option per list, named as its course page row names
 * it, with its course count, opening `/search?designation=<slug>`. Options follow
 * the subject and instructor groups' listbox pattern.
 */
export function DesignationOptions(props: Props) {
  const { id, designations, start, active, labels, hover } = props;
  return (
    <div role="group" aria-labelledby={`${id}-designations`}>
      <div
        id={`${id}-designations`}
        className="search-box-group"
        role="presentation"
      >
        {labels.designations}
      </div>
      {designations.map((designation, index) => {
        const at = start + index;
        return (
          <a
            key={designation.slug}
            id={`${id}-option-${String(at)}`}
            role="option"
            aria-selected={at === active}
            tabIndex={-1}
            className="search-box-option search-box-option-designation"
            href={designationListPath(designation.slug)}
            onPointerMove={hover(at)}
          >
            <span className="search-box-title">
              {designationName(designation, labels)}
            </span>{" "}
            <span className="search-box-level">
              {designation.courseCount === 1
                ? labels.designationOneCourse
                : fillCount(
                    labels.designationCourses,
                    designation.courseCount.toLocaleString(),
                  )}
            </span>
          </a>
        );
      })}
    </div>
  );
}
