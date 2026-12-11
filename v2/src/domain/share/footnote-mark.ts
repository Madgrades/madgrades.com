/**
 * The mark beside a GPA that names its footnote further down the same page
 * (docs/DESIGN.md, Footnotes). Each footnote on a page has its own mark, so a
 * reader can match a number to its calculation by eye.
 */
export type FootnoteMark = "†" | "‡" | `†${number}`;

/**
 * Marks a GPA by term table's GPAs: each links to its term's row in the
 * chart's own list of sources, which starts with this mark and the term.
 */
export const termFootnoteMark = "§";

/**
 * One mark per footnote on a page, in page order: † alone, † and ‡ for two
 * (a compared pair, or a filtered GPA and the whole course's), then †1, †2
 * and on for a longer list such as a shortlist.
 */
export function footnoteMarks(count: number): readonly FootnoteMark[] {
  if (count <= 2) {
    return (["†", "‡"] as const).slice(0, Math.max(count, 0));
  }
  return Array.from(
    { length: count },
    (_, index): FootnoteMark => `†${index + 1}`,
  );
}

/** A dagger's link: the footnote below it on the same page, and its mark. */
export interface FootnoteRef {
  readonly href: `#${string}`;
  readonly mark: FootnoteMark;
}
