import { groupHeading } from "../../../domain/program/group-heading.ts";
import { listingCodes } from "../../../domain/program/listing-codes.ts";
import { readGroups } from "../../../domain/program/required-groups.ts";
import type {
  CourseRange,
  GroupRule,
  MajorView,
} from "../../../domain/program/major.ts";
import type { Grades } from "../../../domain/grades/grades.ts";
import { courseCanonicalPath } from "../../../domain/url/entity-path.ts";

/** A course a requirement names, ready for a course card. */
export interface CourseEntry {
  readonly listing: string;
  /** The listing's codes, one per subject it is cross-listed in. */
  readonly codes: readonly string[];
  readonly title: string;
  /** Its course page; unset when Madgrades has no course for the listing. */
  readonly href: string | undefined;
  readonly grades: Grades | undefined;
  /** The course's ID, for its requisite links; unset off Madgrades. */
  readonly courseId: string | undefined;
  /** A to F grades it has given, to rank choices by how often they're taken. */
  readonly taken: number;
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
  /**
   * Rows naming no course Madgrades could read, such as a table row the
   * Guide's PDF set so its codes came out garbled: their text, as course-db
   * serves it, shown plainly after the courses and never in the plan.
   */
  readonly notes: readonly string[];
  /** Put together from pieces of the Guide's table, so the plan never fixes its courses. */
  readonly pieced: boolean;
}

export interface MajorSections {
  readonly groups: readonly GroupSection[];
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

/** A choice group's lines, most taken first; other groups keep the Guide's order. */
function byTaken(
  rule: GroupRule,
  lines: readonly (readonly OptionEntry[])[],
): readonly (readonly OptionEntry[])[] {
  if (rule.kind !== "courses" && rule.kind !== "credits") {
    return lines;
  }
  const taken = (line: readonly OptionEntry[]) =>
    Math.max(0, ...line.map(optionTaken));
  return [...lines].sort((a, b) => taken(b) - taken(a));
}

/** Choices a pick or credits group shows before "Show all N". */
export const shownChoices = 3;

/** How often an option is taken: its most-taken course's grade count. */
export function optionTaken(option: OptionEntry): number {
  return Math.max(0, ...option.courses.map((course) => course.taken));
}

/**
 * The page's requirement groups. A group of choices lists its options most
 * taken first, by A to F grades given, never by GPA.
 */
export function majorSections(view: MajorView): MajorSections {
  const entry = (listing: string, title: string): CourseEntry => {
    const card = view.courses.get(listing);
    const course = card?.course;
    return {
      listing,
      codes: listingCodes(listing),
      title: course?.title ?? title,
      // Without the title in the address: a major lists up to 850 courses,
      // and repeating each title was a tenth of the page.
      href: course === undefined ? undefined : courseCanonicalPath(course),
      grades: course === undefined ? undefined : card?.grades,
      courseId: course?.id,
      taken: course?.graded ?? 0,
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
    const notes = group.lines.flatMap((line) =>
      line.options
        .filter((option) => option.listings.length === 0 && option.title !== "")
        .map((option) => option.title),
    );
    const section: GroupSection = {
      id: `group-${String(group.number)}`,
      heading: groupHeading(group),
      rule: group.rule,
      lines: byTaken(
        group.rule,
        (flattens(group.rule)
          ? group.lines.flatMap((line) =>
              line.options.map((option) => [option]),
            )
          : group.lines.map((line) => line.options)
        )
          .map((options) =>
            options
              .filter((option) => option.listings.length > 0)
              .map((option): OptionEntry => ({
                courses: option.listings.map((listing) =>
                  entry(listing, option.title),
                ),
              })),
          )
          .filter((options) => options.length > 0),
      ),
      ranges: group.ranges,
      notes,
      pieced: pieced.has(group.number),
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
        notes: [...previous.notes, ...section.notes],
      };
      continue;
    }
    groups.push(section);
  }
  return { groups };
}
