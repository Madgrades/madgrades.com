// Which of a tree's copy-pasted blocks main doesn't already have. jscpd's
// own baseline matches clones by their exact lines, so adding a line inside
// a clone main already has (or splitting it in two) would count as new.
// Instead, each pair of files may keep as many cloned lines as it shares on
// main, plus a small margin; anything past that is a new copy. A block
// main already has in three places can also pair differently once one copy
// goes (jscpd reports pairs, not groups), so a clone is not new either when
// each of its two files already holds its text in one of main's clones.

export interface Clone {
  /** Paths relative to v2/src. */
  readonly files: readonly [string, string];
  readonly lines: number;
  readonly firstStart: number;
  readonly secondStart: number;
  /** The cloned code, as jscpd quotes it from the first file. */
  readonly fragment: string;
}

/** Lines a file pair's clones may grow by before the growth counts as new. */
export const growthMargin = 5;

function pairKey(clone: Clone): string {
  return [...clone.files].sort().join("\n");
}

/**
 * A fragment's words, without whitespace or punctuation: jscpd cuts
 * fragments at token boundaries, so the same block can end at a comma in
 * one pair and a semicolon in another.
 */
function words(fragment: string): string {
  return ` ${(fragment.match(/[\w-]+/g) ?? []).join(" ")} `;
}

/**
 * The clones in `current` that `base` doesn't account for. Within a file
 * pair, each base clone covers current clones (largest first) up to its own
 * size plus the margin, so a shifted, slightly edited or split clone
 * passes, while a second block pasted between the same files fails.
 */
export function newClones(
  current: readonly Clone[],
  base: readonly Clone[],
): Clone[] {
  const capacity = new Map<string, number[]>();
  for (const clone of base) {
    const key = pairKey(clone);
    capacity.set(key, [
      ...(capacity.get(key) ?? []),
      clone.lines + growthMargin,
    ]);
  }
  const baseWords = base.map((clone) => ({
    files: clone.files,
    text: words(clone.fragment),
  }));
  // Whether main already has this text cloned in this file.
  const known = (file: string, text: string) =>
    baseWords.some(
      (clone) => clone.files.includes(file) && clone.text.includes(text),
    );
  return [...current]
    .sort((a, b) => b.lines - a.lines)
    .filter((clone) => {
      const left = capacity.get(pairKey(clone)) ?? [];
      const roomiest = left.reduce(
        (best, room, index) => (room > (left[best] ?? -1) ? index : best),
        0,
      );
      const room = left[roomiest];
      if (room === undefined || room < clone.lines) {
        const text = words(clone.fragment);
        const [first, second] = clone.files;
        return first === second || !known(first, text) || !known(second, text);
      }
      left[roomiest] = room - clone.lines;
      return false;
    });
}
