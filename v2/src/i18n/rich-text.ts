/** A piece of a translated sentence: text, or text inside link number n. */
export type RichPart =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "link"; readonly index: number; readonly text: string };

/**
 * Splits a translated sentence with numbered tags, such as
 * `This project is <0>open source</0>.`, so a whole sentence stays one
 * message while parts of it become links.
 */
export function richParts(message: string): readonly RichPart[] {
  const parts: RichPart[] = [];
  const pattern = /<(\d+)>(.*?)<\/\1>/g;
  let last = 0;
  for (const match of message.matchAll(pattern)) {
    if (match.index > last) {
      parts.push({ kind: "text", text: message.slice(last, match.index) });
    }
    parts.push({ kind: "link", index: Number(match[1]), text: match[2] ?? "" });
    last = match.index + match[0].length;
  }
  if (last < message.length) {
    parts.push({ kind: "text", text: message.slice(last) });
  }
  return parts;
}
