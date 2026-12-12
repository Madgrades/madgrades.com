import { groupHeading } from "../../../domain/program/group-heading.ts";
import { listingCodes } from "../../../domain/program/listing-codes.ts";
import { readGroups } from "../../../domain/program/required-groups.ts";
import type {
  CourseRange,
  GroupRule,
  MajorView,
} from "../../../domain/program/major.ts";
import { typicalOrder } from "../../../domain/program/typical-order.ts";
import type { Grades } from "../../../domain/grades/grades.ts";
import { coursePath } from "../../../domain/url/entity-path.ts";

/** A course a requirement names, ready for a course card. */
export interface CourseEntry {
  readonly listing: string;
  /** The listing's codes, one per subject it is cross-listed in. */
  readonly codes: readonly string[];
  readonly title: string;
  /** Its course page; unset when Madgrades has no course for the listing. */
  readonly href: string | undefined;
  readonly grades: Grades | undefined;
}

/** One way to meet a line: its courses, taken together. */
export interface OptionEntry {
  readonly courses: readonly CourseEntry[];
}

export interface GroupSection {
  readonly id: string;
  readonly heading: string;
  readonly rule: GroupRule;
  /** Each line's options; any one option meets the line. */
  readonly lines: readonly (readonly OptionEntry[])[];
  readonly ranges: readonly CourseRange[];
}

/** One step of the order: its courses, as chips. */
export interface OrderStep {
  readonly courses: readonly {
    readonly listing: string;
    readonly href: string;
  }[];
}

export interface MajorSections {
  readonly groups: readonly GroupSection[];
  readonly order: readonly OrderStep[];
}

/**
 * Whether a group's alternatives are choices like any other line: in "Pick
 * one" or a credits group, MATH 221 or MATH 211 with 213 are just more ways
 * to meet it, so each option is its own line. Elsewhere a line with options
 * is one requirement, shown as a "One of these" box.
 */
function flattens(rule: GroupRule): boolean {
  return (
    rule.kind === "credits" || (rule.kind === "courses" && rule.count === 1)
  );
}

/** Lines a group shows before "Show N more". */
export const shownLines = 6;

/** The page's requirement groups as cards, and the order as chips. */
export function majorSections(view: MajorView): MajorSections {
  const entry = (listing: string, title: string): CourseEntry => {
    const card = view.courses.get(listing);
    const course = card?.course;
    return {
      listing,
      codes: listingCodes(listing),
      title: course?.title ?? title,
      href: course === undefined ? undefined : coursePath(course),
      grades: course === undefined ? undefined : card?.grades,
    };
  };
  // A group naming no course or range is a heading or a note the extractor
  // kept as a group; the notice already sends students to the Guide.
  const { groups: required, pieced } = readGroups(view.groups);
  const listed = required.filter(
    (group) => group.lines.length > 0 || group.ranges.length > 0,
  );
  const groups: GroupSection[] = [];
  for (const group of listed) {
    const section: GroupSection = {
      id: `group-${String(group.number)}`,
      heading: groupHeading(group),
      rule: group.rule,
      lines: (flattens(group.rule)
        ? group.lines.flatMap((line) => line.options.map((option) => [option]))
        : group.lines.map((line) => line.options)
      ).map((options) =>
        options.map((option) => ({
          courses: option.listings.map((listing) =>
            entry(listing, option.title),
          ),
        })),
      ),
      ranges: group.ranges,
    };
    // A table the Guide breaks over rows or pages comes out as runs of
    // groups under one heading; unread ones show as one.
    const previous = groups.at(-1);
    if (
      previous?.rule.kind === "unstated" &&
      section.rule.kind === "unstated" &&
      previous.heading === section.heading
    ) {
      groups[groups.length - 1] = {
        ...previous,
        lines: [...previous.lines, ...section.lines],
        ranges: [...previous.ranges, ...section.ranges],
      };
      continue;
    }
    groups.push(section);
  }
  const order = typicalOrder({
    ...view,
    groups: required.filter((group) => !pieced.has(group.number)),
  }).map((step) => ({
    courses: step.flatMap((listing) => {
      const course = view.courses.get(listing)?.course;
      return course === undefined
        ? []
        : [
            {
              listing: listingCodes(listing)[0] ?? listing,
              href: coursePath(course),
            },
          ];
    }),
  }));
  return { groups, order };
}
