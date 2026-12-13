import type { GroupSection } from "./major-sections.ts";

/** One line of the overview: what a group asks for, in a few words. */
export type GroupSummary =
  /** Every course, named: "MATH 221 and MATH 222". */
  | { readonly kind: "listed"; readonly codes: readonly string[] }
  /** Every course, too many to name: "All 9 courses". */
  | { readonly kind: "all"; readonly count: number }
  /** Every line, some of them a choice: "Take both". */
  | { readonly kind: "allLines"; readonly count: number }
  /** Some of the options: "1 of 5 courses", or options when some are pairs. */
  | {
      readonly kind: "pick";
      readonly count: number;
      readonly total: number;
      readonly pairs: boolean;
    }
  /** Credits from a list: "12 credits from 60 courses"; no total with ranges. */
  | {
      readonly kind: "credits";
      readonly count: number;
      readonly total: number | undefined;
    }
  /** A list whose rule we couldn't read: "15 courses listed, rule unclear". */
  | { readonly kind: "unstated"; readonly total: number };

/** Most courses the overview names before it counts them instead. */
const namedAtMost = 4;

export function groupSummary(group: GroupSection): GroupSummary {
  const options = group.lines.flat();
  const pairs = options.some((option) => option.courses.length > 1);
  switch (group.rule.kind) {
    case "all": {
      // One line of choices is a pick, never "All 1 parts".
      if (group.lines.length === 1 && options.length > 1) {
        return { kind: "pick", count: 1, total: options.length, pairs };
      }
      if (group.lines.some((line) => line.length > 1)) {
        return { kind: "allLines", count: group.lines.length };
      }
      const codes = options.flatMap((option) =>
        option.courses.map((course) => course.codes[0] ?? course.listing),
      );
      return codes.length <= namedAtMost
        ? { kind: "listed", codes }
        : { kind: "all", count: codes.length };
    }
    case "courses":
      return {
        kind: "pick",
        count: group.rule.count,
        total: options.length,
        pairs,
      };
    case "credits":
      return {
        kind: "credits",
        count: group.rule.count,
        // A range, such as any COMP SCI course 400 to 679, has no count.
        total:
          options.length === 0 || group.ranges.length > 0
            ? undefined
            : options.length,
      };
    case "unstated":
      return { kind: "unstated", total: options.length };
  }
}
