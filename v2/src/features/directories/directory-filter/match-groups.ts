import {
  matchRows,
  prepareRows,
  type MatchRange,
} from "../../../domain/text-match/text-match.ts";
import type { LetterGroup } from "../letter-index.ts";

/** A row's text as the filter reads it, in the order the browser reads it. */
export interface FilterFields {
  /** The code before the name, such as `COMP SCI`, or empty. */
  readonly code: string;
  readonly name: string;
  /** The line under the name, when the filter matches and marks it, or empty. */
  readonly note: string;
  /** Text the filter matches but the row doesn't mark, such as a number. */
  readonly extra: string;
  /** Other names that find the row, matched whole, such as `COMP SCI`. */
  readonly nicknames?: readonly string[] | undefined;
}

/** What a filter matched in a row's code, name and note. */
export interface RowMarks {
  readonly code: readonly MatchRange[];
  readonly name: readonly MatchRange[];
  readonly note: readonly MatchRange[];
}

export interface MatchedItem<T> {
  readonly item: T;
  readonly visible: boolean;
  readonly marks: RowMarks | undefined;
}

export interface MatchedGroup<T> {
  readonly letter: string;
  readonly visible: boolean;
  readonly items: readonly MatchedItem<T>[];
}

/**
 * Applies a `?q=` filter on the server as the browser's filter would
 * (`directory-filter.ts`): which rows show, and what in each to mark.
 * `ignored` are words the filter skips.
 */
export function matchGroups<T>(
  groups: readonly LetterGroup<T>[],
  fieldsOf: (item: T) => FilterFields,
  query: string,
  ignored: readonly string[] = [],
): MatchedGroup<T>[] {
  const fields = groups.flatMap((group) => group.items.map(fieldsOf));
  const matches = matchRows(
    prepareRows(
      fields.map(({ code, name, note, extra }) => [code, name, note, extra]),
      fields.map(({ nicknames }) => nicknames ?? []),
    ),
    query,
    { ignored },
  );
  let rowIndex = 0;
  return groups.map((group) => {
    const items = group.items.map((item) => {
      const match = matches[rowIndex++];
      return {
        item,
        visible: match !== undefined,
        marks:
          match === undefined
            ? undefined
            : {
                code: match.ranges[0] ?? [],
                name: match.ranges[1] ?? [],
                note: match.ranges[2] ?? [],
              },
      };
    });
    return {
      letter: group.letter,
      visible: items.some((entry) => entry.visible),
      items,
    };
  });
}

/** How many rows a filter leaves showing. */
export function visibleCount<T>(groups: readonly MatchedGroup<T>[]): number {
  return groups.reduce(
    (sum, group) => sum + group.items.filter((entry) => entry.visible).length,
    0,
  );
}
