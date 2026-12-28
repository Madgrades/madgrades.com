import type { PageEntry, StatementSection } from "./major-sections.ts";

/** An entry shown on its own, or statements in a row shown as one list. */
export type SectionBlock =
  | { readonly kind: "single"; readonly index: number }
  | {
      readonly kind: "run";
      readonly index: number;
      readonly statements: readonly StatementSection[];
    };

/** Whether a statement can be one row of several. */
const isRow = (entry: PageEntry | undefined): entry is StatementSection =>
  entry?.kind === "statement" && entry.offers === undefined;

/**
 * "Global Perspectives: Complete 3 credits." or a text with bullets of its
 * own, which is whole by itself.
 */
const isWhole = ({ sentence }: StatementSection): boolean =>
  sentence !== undefined && /\.$|\u2022|\n/.test(sentence);

/**
 * Where the statements that head the list at `end` start, or `end`: "Core,
 * 12 credits" over the core's lists stays their heading, and no row.
 */
function leadStart(
  entries: readonly PageEntry[],
  start: number,
  end: number,
): number {
  const list = entries[end];
  const last = entries[end - 1];
  if (
    list?.kind !== "list" ||
    !isRow(last) ||
    last.heading === undefined ||
    (list.heading !== last.heading && isWhole(last))
  ) {
    return end;
  }
  let lead = end - 1;
  while (lead > start && entries[lead - 1]?.heading === last.heading) {
    lead -= 1;
  }
  return lead;
}

/**
 * A section's entries, with each run of statements as one block, so ten of
 * them read as a list and not as ten headings.
 */
export function sectionBlocks(
  entries: readonly PageEntry[],
): readonly SectionBlock[] {
  const blocks: SectionBlock[] = [];
  let index = 0;
  while (index < entries.length) {
    let end = index;
    while (isRow(entries[end])) {
      end += 1;
    }
    end = leadStart(entries, index, end);
    if (end - index > 1) {
      blocks.push({
        kind: "run",
        index,
        statements: entries.slice(index, end).filter(isRow),
      });
      index = end;
    } else {
      blocks.push({ kind: "single", index });
      index += 1;
    }
  }
  return blocks;
}
