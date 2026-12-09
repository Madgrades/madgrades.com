/**
 * Course and instructor URLs: `/courses/<code>/<title-label>` and
 * `/instructors/<code>/<name-label>`. Only the code is looked up; the label
 * is the current title or name, for people, and `/courses/<code>` alone is
 * the canonical URL. Codes are course-db's permanent short codes, lowercase
 * letters only, so they never look like a UUID, an instructor's number or a
 * listing such as `psych-202`.
 */

/** The longest a label gets; it's cut at a word boundary. */
const maxLabelLength = 50;

/**
 * A title or name as a URL label: lowercase words joined by dashes,
 * accents dropped, `&` as "and", cut at a word boundary to at most 50
 * characters. Empty when it has no letters or digits.
 */
export function urlLabel(text: string): string {
  const words = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
  let label = "";
  for (const word of words) {
    const next = label === "" ? word : `${label}-${word}`;
    if (next.length > maxLabelLength) {
      break;
    }
    label = next;
  }
  // A first word longer than the limit is cut rather than dropped.
  return label === "" ? (words[0] ?? "").slice(0, maxLabelLength) : label;
}

/** A course's canonical path, `/courses/<code>`. */
export function courseCanonicalPath(course: { readonly code: string }): string {
  return `/courses/${course.code}`;
}

/** A course's path with its title's label, the form links use. */
export function coursePath(course: {
  readonly code: string;
  readonly title: string;
}): string {
  const label = urlLabel(course.title);
  return label === ""
    ? courseCanonicalPath(course)
    : `${courseCanonicalPath(course)}/${label}`;
}

/** An instructor's canonical path, `/instructors/<code>`. */
export function instructorCanonicalPath(instructor: {
  readonly code: string;
}): string {
  return `/instructors/${instructor.code}`;
}

/** An instructor's path with their name's label, the form links use. */
export function instructorPath(instructor: {
  readonly code: string;
  readonly name: string;
}): string {
  const label = urlLabel(instructor.name);
  return label === ""
    ? instructorCanonicalPath(instructor)
    : `${instructorCanonicalPath(instructor)}/${label}`;
}

/** A subject's path, `/subjects/<registrar code>`, such as `/subjects/266`. */
export function subjectPath(code: string): string {
  return `/subjects/${encodeURIComponent(code)}`;
}

/** Whether `segment` is shaped like a code: letters only, any case. */
export function isCode(segment: string): boolean {
  return /^[a-z]+$/i.test(segment);
}

/**
 * Whether a page asked for as `segment` (the URL's code or ID) and `label`
 * (the rest of its path, or empty) is already at its URL: its `code` as it
 * is, with no label or its `currentLabel`. Anything else redirects there.
 */
export function isCurrentPath(
  segment: string,
  label: string,
  code: string,
  currentLabel: string,
): boolean {
  return segment === code && (label === "" || label === currentLabel);
}
