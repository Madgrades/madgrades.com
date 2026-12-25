import type { CreditSpan, RequirementGroup } from "./major.ts";
import { cleaned } from "./guide-text.ts";

/** Whether a group is a row of the table that sums the major up. */
export const isSummary = (group: RequirementGroup): boolean =>
  /^summary of/i.test(group.section.trim());

/** A row of that table: a part of the major, or the total, and its credits. */
export interface SummaryRow {
  readonly number: number;
  /** The Guide's label: `Mathematics`, `Total Credits`. */
  readonly label: string;
  /** Undefined where the Guide prints none, as beside `Design`. */
  readonly credits: CreditSpan | undefined;
  readonly total: boolean;
  /** Whether the page has it nowhere else, so its overview needs it. */
  readonly onlyHere: boolean;
}

const total = /^total credits$/i;

/** Credits for any course at all, so the Guide may print no list of them. */
const freeElectives = /^free electives?\b/i;

/**
 * The table's rows, as printed. The page has most of them again: they name a
 * section below, a part of one or a course in it. Only here are the total,
 * unless a table below has the same, and free electives without a section of
 * their own. The numbers are the Guide's, never our sums.
 */
export function summaryRows(
  groups: readonly RequirementGroup[],
): readonly SummaryRow[] {
  const others = groups.filter((group) => !isSummary(group));
  return groups.filter(isSummary).map(({ number, label: text, credits }) => {
    const label = cleaned(text);
    const isTotal = total.test(label);
    return {
      number,
      label,
      credits,
      total: isTotal,
      onlyHere: isTotal
        ? !others.some(
            (other) =>
              total.test(cleaned(other.label)) &&
              other.credits?.min === credits?.min &&
              other.credits?.max === credits?.max,
          )
        : freeElectives.test(label) &&
          !others.some(
            (other) =>
              freeElectives.test(other.section) ||
              freeElectives.test(other.label),
          ),
    };
  });
}
