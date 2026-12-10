/** One text span from a substring highlight split. */
export interface HighlightSegment {
  readonly text: string;
  readonly match: boolean;
}

/**
 * Splits `text` into plain and matched segments for `<mark>` rendering.
 * Matches query words case-insensitively without mutating original casing.
 */
export function splitHighlight(
  text: string,
  query: string,
): readonly HighlightSegment[] {
  if (text === "") {
    return [];
  }
  const rawTokens = query
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((token) => token.length > 0);
  if (rawTokens.length === 0) {
    return [{ text, match: false }];
  }
  // Ignore single-character tokens when longer words exist so queries like
  // "m renault" don't highlight every "m" in the name.
  const longTokens = rawTokens.filter((token) => token.length >= 2);
  const tokens = [...new Set(longTokens.length > 0 ? longTokens : rawTokens)];

  const lower = text.toLowerCase();
  const ranges: { start: number; end: number }[] = [];
  for (const token of tokens) {
    let from = 0;
    while (from < lower.length) {
      const idx = lower.indexOf(token, from);
      if (idx === -1) {
        break;
      }
      ranges.push({ start: idx, end: idx + token.length });
      from = idx + token.length;
    }
  }
  if (ranges.length === 0) {
    return [{ text, match: false }];
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [];
  for (const range of ranges) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && range.start <= prev.end) {
      prev.end = Math.max(prev.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), match: false });
    }
    segments.push({ text: text.slice(range.start, range.end), match: true });
    cursor = range.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }
  return segments;
}

/**
 * Splits a translated sentence around a unique sentinel placeholder so an
 * inline highlighted node can be inserted in any locale's word order.
 */
export function splitAroundSentinel(
  sentence: string,
  sentinel: string,
): readonly [string, string] {
  const index = sentence.indexOf(sentinel);
  if (index === -1) {
    return [sentence, ""];
  }
  return [sentence.slice(0, index), sentence.slice(index + sentinel.length)];
}
