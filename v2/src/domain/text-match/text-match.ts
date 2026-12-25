/**
 * Matches a directory filter against rows of text fields (a subject's code,
 * name and number; an instructor's name), forgiving case, accents and small
 * typos, and says which characters matched so a row can mark them. The same
 * function runs on the server for `?q=` and in the browser as the filter
 * changes, so both mark the same text.
 */

/** Characters `[start, end)` of one field's original text. */
export interface MatchRange {
  readonly start: number;
  readonly end: number;
}

export interface RowMatch {
  /** One list of ranges per field, in the row's field order. */
  readonly ranges: readonly (readonly MatchRange[])[];
}

/** One piece of a field's text, marked when it matched. */
export interface MarkSegment {
  readonly text: string;
  readonly marked: boolean;
}

interface Word {
  /** Lowercased, without accents. */
  readonly folded: string;
  readonly start: number;
  /** Original offset after each folded character, to map a prefix back. */
  readonly ends: readonly number[];
}

interface TokenMatch {
  readonly field: number;
  readonly range: MatchRange;
}

// Combining marks belong to their letter's word, for text that is still
// decomposed.
const wordPattern = /[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu;

/** Compatibility decomposition also folds ligatures such as "ﬁ" to "fi". */
function foldChar(char: string): string {
  return char.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

function wordsOf(text: string): Word[] {
  return [...text.matchAll(wordPattern)].map((found) => {
    let offset = found.index;
    let folded = "";
    const ends: number[] = [];
    for (const char of found[0]) {
      offset += char.length;
      const pieces = foldChar(char);
      if (pieces === "" && ends.length > 0) {
        // A combining mark: a match of its letter covers it too.
        ends[ends.length - 1] = offset;
      }
      for (const piece of pieces) {
        folded += piece;
        ends.push(offset);
      }
    }
    return { folded, start: found.index, ends };
  });
}

// Two lone letters joined by "&", as in "L&S".
const joinedLetters =
  /(?<![\p{L}\p{N}])([\p{L}\p{N}])\s?&\s?([\p{L}\p{N}])(?![\p{L}\p{N}])/gu;

/**
 * The query's words. "L&S" is one, "ls", which `acrossWords` finds as the
 * initials of a field; as two it would match every l word beside an s word.
 */
function queryTokens(query: string): string[] {
  return wordsOf(query.replace(joinedLetters, "$1$2")).map(
    (word) => word.folded,
  );
}

/**
 * The query's words without those that start one of `ignored`, from 3
 * letters on so half of "major" already goes; all of them when none is left.
 */
function withoutIgnored(
  tokens: readonly string[],
  ignored: readonly string[],
): readonly string[] {
  const kept = tokens.filter(
    (token) =>
      token.length < 3 || !ignored.some((word) => word.startsWith(token)),
  );
  return kept.length === 0 ? tokens : kept;
}

/**
 * A token that is one of a nickname's words, its initials, or all its
 * letters. Never a prefix: "ca" would find every major of CALS.
 */
function nicknameMatch(words: readonly Word[], token: string): boolean {
  return (
    words.some((word) => word.folded === token) ||
    (words.length > 1 &&
      (words.map((word) => word.folded[0] ?? "").join("") === token ||
        words.map((word) => word.folded).join("") === token))
  );
}

/**
 * The typos a query word may have: none under 4 letters, 2 from 8, and none
 * in a number, where a typo is another subject.
 */
function allowedTypos(token: string): number {
  if (/^\d+$/.test(token)) {
    return 0;
  }
  if (token.length >= 8) {
    return 2;
  }
  return token.length >= 4 ? 1 : 0;
}

/**
 * Edit distance counting a swap of neighbors as one edit (optimal string
 * alignment), so "scei" is one typo from "scie".
 */
export function typoDistance(a: string, b: string): number {
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    const row: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      if (i === 0) {
        row.push(j);
        continue;
      }
      const above = rows[i - 1] ?? [];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        (above[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (above[j - 1] ?? 0) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, (rows[i - 2]?.[j - 2] ?? 0) + 1);
      }
      row.push(best);
    }
    rows.push(row);
  }
  return rows[a.length]?.[b.length] ?? 0;
}

function prefixRange(word: Word, length: number): MatchRange {
  return { start: word.start, end: word.ends[length - 1] ?? word.start };
}

/** A token that starts one of the field's words. */
function wordPrefix(words: readonly Word[], token: string): MatchRange[] {
  return words
    .filter((word) => word.folded.startsWith(token))
    .map((word) => prefixRange(word, token.length));
}

/**
 * A token that runs across a multi-word field's words with the spaces left
 * out ("compsci" for COMP SCI), or is its initials ("cs", "ece").
 */
function acrossWords(words: readonly Word[], token: string): MatchRange[] {
  if (words.length < 2 || token.length < 2) {
    return [];
  }
  if (words.map((word) => word.folded[0] ?? "").join("") === token) {
    return words.map((word) => prefixRange(word, 1));
  }
  const ranges: MatchRange[] = [];
  let rest = token;
  for (const word of words) {
    if (rest === "") {
      break;
    }
    if (word.folded.startsWith(rest)) {
      ranges.push(prefixRange(word, rest.length));
      rest = "";
    } else if (rest.startsWith(word.folded)) {
      ranges.push(prefixRange(word, word.folded.length));
      rest = rest.slice(word.folded.length);
    } else {
      return [];
    }
  }
  // One word's worth is a plain prefix, found already.
  return rest === "" && ranges.length > 1 ? ranges : [];
}

/** Whole words within the token's allowed typos of it, or of their start. */
function withTypos(words: readonly Word[], token: string): MatchRange[] {
  const typos = allowedTypos(token);
  if (typos === 0) {
    return [];
  }
  return words
    .filter((word) => {
      const shortest = Math.max(1, token.length - typos);
      const longest = Math.min(word.folded.length, token.length + typos);
      for (let length = shortest; length <= longest; length++) {
        if (typoDistance(token, word.folded.slice(0, length)) <= typos) {
          return true;
        }
      }
      return false;
    })
    .map((word) => prefixRange(word, word.folded.length));
}

function exactMatches(fields: readonly Word[][], token: string): TokenMatch[] {
  return fields.flatMap((words, field) =>
    [...wordPrefix(words, token), ...acrossWords(words, token)].map(
      (range) => ({ field, range }),
    ),
  );
}

function typoMatches(fields: readonly Word[][], token: string): TokenMatch[] {
  return fields.flatMap((words, field) =>
    withTypos(words, token).map((range) => ({ field, range })),
  );
}

function mergeRanges(ranges: readonly MatchRange[]): MatchRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged: MatchRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last !== undefined && range.start <= last.end) {
      merged[merged.length - 1] = {
        start: last.start,
        end: Math.max(last.end, range.end),
      };
    } else {
      merged.push(range);
    }
  }
  return merged;
}

/** Rows split into words once, to match each change of the filter. */
export interface PreparedRows {
  readonly rows: readonly (readonly Word[][])[];
  /** Each row's nicknames, matched whole and never marked. */
  readonly nicknames: readonly (readonly (readonly Word[])[])[];
}

/**
 * Text as rows show it and the matcher reads it: composed (NFC), so
 * offsets into one are offsets into the other.
 */
export function shownText(text: string): string {
  return text.normalize("NFC");
}

/**
 * Splits each row's fields into words, for `matchRows`, and each row's
 * `nicknames`, other names a row is found by but doesn't show.
 */
export function prepareRows(
  rows: readonly (readonly string[])[],
  nicknames: readonly (readonly string[])[] = [],
): PreparedRows {
  return {
    nicknames: rows.map((_, r) =>
      (nicknames[r] ?? []).map((text) => wordsOf(shownText(text))),
    ),
    rows: rows.map((fields) => fields.map((text) => wordsOf(shownText(text)))),
  };
}

export interface MatchOptions {
  /**
   * Decide which words are typos row by row, for rows that a search
   * already chose, rather than across every row.
   */
  readonly typosPerRow?: boolean;
  /** Words that say nothing here, such as "major" on the list of majors. */
  readonly ignored?: readonly string[];
}

/**
 * Matches `query` against every row; a row matches when each query word
 * does. As in api-v2's search, a word gets typo matches only when it starts
 * no word in any row, so "biol" finds Biology and not Biosciences, while
 * "scei" finds Sciences: a typo match never shows beside an exact one, so
 * exact matches always come first without reordering the list. An empty
 * query matches every row with no ranges; a query with no letters or
 * digits matches none.
 */
export function matchRows(
  prepared: PreparedRows,
  query: string,
  options: MatchOptions = {},
): (RowMatch | undefined)[] {
  const tokens = withoutIgnored(
    queryTokens(shownText(query)),
    options.ignored ?? [],
  );
  if (tokens.length === 0) {
    const match = query.trim() === "" ? { ranges: [] } : undefined;
    return prepared.rows.map((fields) =>
      match === undefined ? undefined : { ranges: fields.map(() => []) },
    );
  }
  const exact = prepared.rows.map((fields) =>
    tokens.map((token) => exactMatches(fields, token)),
  );
  const byNickname = prepared.nicknames.map((names) =>
    tokens.map((token) => names.some((words) => nicknameMatch(words, token))),
  );
  const typoEverywhere = tokens.map(
    (_, t) =>
      exact.every((row) => row[t]?.length === 0) &&
      byNickname.every((row) => row[t] !== true),
  );
  return prepared.rows.map((fields, r) => {
    const found: TokenMatch[] = [];
    for (const [t, token] of tokens.entries()) {
      const exactHere = exact[r]?.[t] ?? [];
      const typo =
        options.typosPerRow === true
          ? exactHere.length === 0
          : typoEverywhere[t] === true;
      const matches = typo ? typoMatches(fields, token) : exactHere;
      if (matches.length === 0 && byNickname[r]?.[t] !== true) {
        return undefined;
      }
      found.push(...matches);
    }
    return {
      ranges: fields.map((_, field) =>
        mergeRanges(found.filter((m) => m.field === field).map((m) => m.range)),
      ),
    };
  });
}

/** Splits `text` into unmarked and marked pieces by `ranges`. */
export function markSegments(
  text: string,
  ranges: readonly MatchRange[],
): MarkSegment[] {
  const segments: MarkSegment[] = [];
  let at = 0;
  for (const { start, end } of ranges) {
    if (start > at) {
      segments.push({ text: text.slice(at, start), marked: false });
    }
    segments.push({ text: text.slice(start, end), marked: true });
    at = end;
  }
  if (at < text.length) {
    segments.push({ text: text.slice(at), marked: false });
  }
  return segments;
}
