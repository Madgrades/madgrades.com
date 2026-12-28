import {
  type DesignationList,
  type DesignationTexts,
  designationNameParts,
  suggestedSlugs,
  type TagSuggestion,
} from "../../domain/course/course-tags.ts";
import { designationListPath } from "../../domain/url/entity-path.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";

/** The text of the catalog designation group, translated on the server. */
export interface DesignationLabels {
  /** The group's heading. */
  readonly designations: string;
  /** `{category}` and `{value}`, such as "{category}: {value}". */
  readonly designationName: string;
  /** The plain words a course page's rows use for each category. */
  readonly designationTexts: DesignationTexts;
  /** The page's language, for each list's course count. */
  readonly designationLocale: string;
  readonly designationOneCourse: string;
  /** `{count}` courses. */
  readonly designationCourses: string;
}

interface Props {
  /** The listbox's id prefix: each option's id is `${id}-option-${index}`. */
  readonly id: string;
  readonly designations: readonly TagSuggestion[];
  /** The first option's index in the whole list, for ids and the arrows. */
  readonly start: number;
  readonly active: number;
  readonly labels: DesignationLabels;
  /** The search page's filters, which picking a list keeps. */
  readonly keep: readonly (readonly [string, string])[] | undefined;
  readonly hover: (index: number) => (event: PointerEvent) => void;
}

/**
 * A designation named on its own, such as "Breadth: Humanities" or
 * "Communication B" (`designationNameParts`). The value is quoted
 * from the catalog in English, so it alone is marked `lang="en"`.
 */
function DesignationName(props: {
  readonly designation: DesignationList;
  readonly labels: DesignationLabels;
}) {
  const name = designationNameParts(
    props.designation,
    props.labels.designationTexts,
  );
  if (name.kind === "value") {
    return <span lang="en">{name.value}</span>;
  }
  if (name.kind === "label") {
    return name.label;
  }
  return (
    <>
      {props.labels.designationName
        .split(/(\{category\}|\{value\})/)
        .map((part) =>
          part === "{category}" ? (
            name.label
          ) : part === "{value}" ? (
            <span lang="en">{name.value}</span>
          ) : (
            part
          ),
        )}
    </>
  );
}

/**
 * The search box's group of catalog designation lists (Labs,
 * `catalog-tags`): one option per list, with its course count, opening `/search?designation=<slug>`. Options follow
 * the subject and instructor groups' listbox pattern.
 */
export function DesignationOptions(props: Props) {
  const { id, designations, start, active, labels, keep, hover } = props;
  // Beside other filters, a list's own count isn't how many would show.
  const counts = keep === undefined || keep.length === 0;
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
        const slugs = suggestedSlugs(designation);
        return (
          <a
            key={slugs.join()}
            id={`${id}-option-${String(at)}`}
            role="option"
            aria-selected={at === active}
            tabIndex={-1}
            className="search-box-option search-box-option-designation"
            href={designationListPath(slugs, keep)}
            onPointerMove={hover(at)}
          >
            <span className="search-box-title">
              {"slugs" in designation ? (
                designation.name
              ) : (
                <DesignationName designation={designation} labels={labels} />
              )}
            </span>{" "}
            {counts && (
              <span className="search-box-level">
                {designation.courseCount === 1
                  ? labels.designationOneCourse
                  : fillTemplate(labels.designationCourses, {
                      count: designation.courseCount.toLocaleString(
                        labels.designationLocale,
                      ),
                    })}
              </span>
            )}
          </a>
        );
      })}
    </div>
  );
}
