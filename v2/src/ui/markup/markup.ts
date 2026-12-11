// HTML for long repeated rows (citation lists, chart columns, tiles), built as
// one string and rendered with `set:markup`. Astro writes every expression,
// attribute and component of a template as its own chunk, and on a course
// page those 20,000 chunks took most of the render; a list built here is one
// chunk (docs/PERFORMANCE.md, "Long lists render as one string"). Values are
// escaped unless they are `Markup` already. Elements built here carry no
// scoped style class, so their styles are `:global()` under a scoped parent.

/** HTML that is already escaped. */
export class Markup {
  constructor(readonly html: string) {}
  toString(): string {
    return this.html;
  }
}

export type MarkupValue =
  Markup | string | number | false | null | undefined | readonly MarkupValue[];

const escapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const special = /[&<>"']/;

/** `text` with the characters HTML gives meaning to escaped. */
export function escapeHtml(text: string): string {
  // Most values (names, numbers, paths) have nothing to escape.
  return special.test(text)
    ? text.replace(/[&<>"']/g, (char) => escapes[char] ?? char)
    : text;
}

function write(value: MarkupValue): string {
  if (value instanceof Markup) {
    return value.html;
  }
  if (Array.isArray(value)) {
    let out = "";
    for (const item of value as readonly MarkupValue[]) {
      out += write(item);
    }
    return out;
  }
  if (value === undefined || value === null || value === false) {
    return "";
  }
  return escapeHtml(String(value));
}

/**
 * A template of HTML: the literal parts are trusted, each value is escaped,
 * arrays are joined, and `undefined`, `null` and `false` write nothing.
 */
export function markup(
  strings: TemplateStringsArray,
  ...values: readonly MarkupValue[]
): Markup {
  let out = strings[0] ?? "";
  for (let i = 0; i < values.length; i++) {
    out += write(values[i]) + (strings[i + 1] ?? "");
  }
  return new Markup(out);
}

/**
 * ` name="value"`, escaped, or nothing when the value is `undefined` or
 * `false`; `true` writes the bare name.
 */
export function attr(
  name: string,
  value: string | number | boolean | undefined,
): Markup {
  if (value === undefined || value === false) {
    return new Markup("");
  }
  return new Markup(
    value === true ? ` ${name}` : ` ${name}="${escapeHtml(String(value))}"`,
  );
}
