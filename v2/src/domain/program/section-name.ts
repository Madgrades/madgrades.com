import { cleaned } from "./guide-text.ts";

/** Words of the Guide's upper-case headings that keep their capitals. */
const abbreviations =
  /\([a-z& ]{2,9}\)|\b(?:i sy e|l i s|cs&d|gen&ws|amep|bba|bla|bsn|philos|i{1,3}|iv)\b|\bu\.s\./g;
const properNames =
  /\b(?:(?:east|south|southeast|central) asian?|asian|(?:eastern|western) europe|middle east|latin america|caribbean|oceania|russia|african?|american|european|english|latin|greek|hebrew|chinese|japanese|korean)\b/g;

/** An upper-case heading in sentence case, keeping `(R M I)` as printed. */
export function sentenceCase(text: string): string {
  const lower = text
    .toLowerCase()
    .replace(abbreviations, (short) => short.toUpperCase())
    .replace(properNames, (words) =>
      words.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
    );
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** A section's heading, or undefined when it only says these are requirements. */
export function sectionName(section: string): string | undefined {
  const text = cleaned(section)
    .replace(/^requirements for the major\b\s*/i, "")
    .replace(/:$/, "");
  if (
    /^(?:(?:major|course) )?requirements\b(?: for the major)?(?: are)?$|^$/i.test(
      text,
    )
  ) {
    return undefined;
  }
  // The Guide stacks an upper-case heading over a mixed-case one.
  const inner = /^(?:[A-Z&,/-]+\s+)+([A-Z][a-z].*)$/.exec(text)?.[1];
  // Or before it: "MAJOR DEPTH: Organisms".
  const [, outer, own] =
    /^([^a-z]*[A-Z]{2}[^a-z]*): (.*[a-z].*)$/.exec(text) ?? [];
  return outer !== undefined && own !== undefined
    ? `${sentenceCase(outer)}: ${own}`
    : (inner ?? (text === text.toUpperCase() ? sentenceCase(text) : text));
}
