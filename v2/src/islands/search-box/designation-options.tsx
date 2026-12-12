import type { DesignationList } from "../../domain/course/course-tags.ts";
import { designationListPath } from "../../domain/url/entity-path.ts";
import { fillCount } from "./suggestions.ts";

/** The text of the catalog designation group, translated on the server. */
export interface DesignationLabels {
  /** The group's heading. */
  readonly designations: string;
  /** `{category}` and `{value}`, such as "{category}: {value}". */
  readonly designationName: string;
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

/** A designation as the catalog prints it, such as "Core GenEd: Social ...". */
export function designationName(
  designation: DesignationList,
  labels: DesignationLabels,
): string {
  return labels.designationName
    .replace(/\{category\}/, () => designation.category)
    .replace(/\{value\}/, () => designation.value);
}

/**
 * The search box's group of catalog designation lists (Labs,
 * `catalog-tags`): one option per list, named as the catalog prints it with
 * its course count, opening `/search?designation=<slug>`. Options follow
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
            <span className="search-box-title" lang="en">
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
