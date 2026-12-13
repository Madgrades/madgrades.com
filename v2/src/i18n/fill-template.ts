// Fills a translated template's placeholders, such as "{count} grades", for
// islands, which get their messages already translated from the server and
// put the numbers in themselves. Each placeholder is replaced once, and a
// value is inserted as is: a "$&" in a course title stays "$&".

/** The template with each `{name}` replaced by its value. */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  let filled = template;
  for (const [name, value] of Object.entries(values)) {
    filled = filled.replace(`{${name}}`, () => value);
  }
  return filled;
}
