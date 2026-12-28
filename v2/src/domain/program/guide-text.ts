/** A paragraph or a list of the Guide's text. */
export type TextBlock =
  | { readonly kind: "paragraph"; readonly text: string }
  | { readonly kind: "bullets"; readonly items: readonly string[] }
  | {
      readonly kind: "numbers";
      /** The first item's number, which bullets between items can raise. */
      readonly start: number;
      readonly items: readonly string[];
    };

/** The Guide's text without web addresses and page references, line by line. */
export function cleaned(text: string): string {
  return text
    .replace(/\s*\((?:https?:|p\. ?\d)[^)]*(?:\)|$)/gi, "")
    .replace(/\s*\((?:e\.g\.,?)?\s*$/, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n\s*/g, "\n")
    .trim();
}

/** Where an item or a line starts: its marker, and where its words begin. */
interface Mark {
  readonly at: number;
  readonly from: number;
  readonly kind: "paragraph" | "bullet" | "number";
  readonly number: number;
}

/**
 * The numbers that count items: "1." and "2." and so on, in order. A lone
 * "1." is part of a name ("1. Directed Study"), and one in the middle of a
 * line counts only after a pause and before a capital.
 */
function numberMarks(text: string): readonly Mark[] {
  const marks: Mark[] = [];
  let run: Mark[] = [];
  const endRun = () => {
    if (run.length > 1) {
      marks.push(...run);
    }
    run = [];
  };
  for (const match of text.matchAll(/(?<=^|\s)(\d{1,2})\. ?(?=\S)/g)) {
    const at = match.index;
    const number = Number(match[1]);
    const before = text.slice(0, at);
    const startsLine = /(?:^|\n)$/.test(before);
    const capital = /^[\p{Lu}\d"\u201c(]/u.test(
      text.slice(at + match[0].length),
    );
    if (number === 1 && (startsLine || (capital && /[.:;,)] $/.test(before)))) {
      endRun();
    } else if (number !== run.length + 1 || run.length === 0) {
      continue;
    } else if (!startsLine && !capital) {
      continue;
    }
    run.push({ at, from: at + match[0].length, kind: "number", number });
  }
  endRun();
  return marks;
}

/**
 * The paragraphs and lists of a label. The data keeps the Guide's bullets as
 * a bullet sign, its numbers as "1.", and its paragraphs as lines.
 */
export function guideText(text: string): readonly TextBlock[] {
  const items: readonly Mark[] = [
    ...[...text.matchAll(/\u2022\s*/g)].map((match): Mark => ({
      at: match.index,
      from: match.index + match[0].length,
      kind: "bullet",
      number: 0,
    })),
    ...numberMarks(text),
  ];
  const starts = new Set(items.map((mark) => mark.at));
  const lines = [
    0,
    ...[...text.matchAll(/\n+/g)].map((m) => m.index + m[0].length),
  ]
    .filter((at) => !starts.has(at))
    .map((at): Mark => ({ at, from: at, kind: "paragraph", number: 0 }));
  const marks = [...lines, ...items].sort((a, b) => a.at - b.at);
  const blocks: TextBlock[] = [];
  for (const [index, mark] of marks.entries()) {
    const words = text.slice(mark.from, marks[index + 1]?.at).trim();
    const last = blocks.at(-1);
    if (words === "") {
      continue;
    }
    if (mark.kind === "paragraph") {
      blocks.push({ kind: "paragraph", text: words });
    } else if (mark.kind === "bullet") {
      if (last?.kind === "bullets") {
        blocks[blocks.length - 1] = { ...last, items: [...last.items, words] };
      } else {
        blocks.push({ kind: "bullets", items: [words] });
      }
    } else if (
      last?.kind === "numbers" &&
      mark.number === last.start + last.items.length
    ) {
      blocks[blocks.length - 1] = { ...last, items: [...last.items, words] };
    } else {
      blocks.push({ kind: "numbers", start: mark.number, items: [words] });
    }
  }
  return blocks;
}
