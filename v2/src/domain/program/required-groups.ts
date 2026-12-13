import type { GroupRule, RequirementGroup } from "./major.ts";

/**
 * Headings of tables the Guide prints with a major that aren't what the
 * major asks for: advice such as "Preparation for PhD programs in
 * Economics" or "Interested in the Chinese major? Try these courses", honors
 * in the major, which is optional, and the requirements every CALS program
 * repeats.
 */
const notTheMajor =
  /^(?:\d+ )?(?:preparation for|preparatory|recommended|advising|cals |college requirements|graduate study)|\bhonors\b|\binterested in\b|\btry these\b/i;

/** A label that is the rest of an alternative, such as `or E C E/ Ethics…`. */
const alternativeLabel = /^or\s|\/$/;

/** "Data Modeling: complete both" asks for every course. */
const bothOrAll = /\b(?:complete|select|choose|take)\s+(?:both|all)\b/i;

/**
 * Courses listed with no label count as all required, but a long unlabeled
 * list is a list to choose from whose rule the Guide states in prose.
 */
const longestUnlabeledAll = 8;

/**
 * Sections whose unlabeled courses are a list to choose from: lettered
 * categories ("A. Cellular and Molecular Biology"), approved lists and
 * electives.
 */
const choiceSection = /^[A-H]\.\s|^approved\b|\belectives?\b/i;

function ruleOf(group: RequirementGroup): GroupRule {
  if (group.rule.kind === "unstated" && bothOrAll.test(group.label)) {
    return { kind: "all" };
  }
  if (
    group.rule.kind === "all" &&
    group.label.trim() === "" &&
    (group.lines.length > longestUnlabeledAll ||
      choiceSection.test(group.section.trim()))
  ) {
    return { kind: "unstated" };
  }
  return group.rule;
}

/** The groups a major asks for, and which of them we joined from pieces. */
export interface ReadGroups {
  readonly groups: readonly RequirementGroup[];
  /**
   * Groups put together from a rule and a list, or from an alternative
   * wrapped onto a group of its own: shown, but never as fixed courses in
   * the plan, as the join is our reading, not the Guide's.
   */
  readonly pieced: ReadonlySet<number>;
}

/**
 * The groups a major asks for, as students should read them. Advice, honors
 * and college-wide tables are left out; a group whose label is the wrapped
 * rest of an alternative ("or MATH/ …") joins the group before it; a rule
 * with no courses ("Choose one from the following:") takes the unlabeled
 * list after it in the same section; "complete both" reads as every course;
 * and a list with no label that is long, or under a heading of choices,
 * reads as unstated.
 */
export function readGroups(groups: readonly RequirementGroup[]): ReadGroups {
  const kept: RequirementGroup[] = [];
  const pieced = new Set<number>();
  for (const group of groups) {
    if (
      notTheMajor.test(group.section.trim()) ||
      notTheMajor.test(group.label.trim())
    ) {
      continue;
    }
    const previous = kept.at(-1);
    const rule = ruleOf(group);
    if (previous !== undefined) {
      const ruleWithNoCourses =
        previous.lines.length === 0 &&
        previous.ranges.length === 0 &&
        previous.rule.kind !== "unstated" &&
        previous.section.trim() === group.section.trim() &&
        rule.kind === "unstated";
      if (alternativeLabel.test(group.label.trim()) || ruleWithNoCourses) {
        kept[kept.length - 1] = {
          ...previous,
          lines: [...previous.lines, ...group.lines],
          ranges: [...previous.ranges, ...group.ranges],
        };
        pieced.add(previous.number);
        continue;
      }
    }
    kept.push({ ...group, rule });
  }
  return { groups: kept, pieced };
}
