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

/**
 * The last path segment of a course's prerequisites page,
 * `/courses/<code>/<title-label>/prerequisites`, so no title label may be
 * only this word.
 */
export const prerequisitesSegment = "prerequisites";

/** A course's prerequisites page's canonical path, `/courses/<code>/prerequisites`. */
export function prerequisitesCanonicalPath(course: {
  readonly code: string;
}): string {
  return `${courseCanonicalPath(course)}/${prerequisitesSegment}`;
}

/** A course's prerequisites page's path with its title's label, the form links use. */
export function prerequisitesPath(course: {
  readonly code: string;
  readonly title: string;
}): string {
  return `${coursePath(course)}/${prerequisitesSegment}`;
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

/** A subject's URL label: its name's label, falling back to its abbreviation. */
export function subjectLabel(subject: {
  readonly name?: string | undefined;
  readonly abbreviation?: string | undefined;
}): string {
  const fromName = subject.name === undefined ? "" : urlLabel(subject.name);
  if (fromName !== "") {
    return fromName;
  }
  return subject.abbreviation === undefined
    ? ""
    : urlLabel(subject.abbreviation);
}

/** A subject's bare code path, `/subjects/<registrar code>`, such as `/subjects/266`. */
export function subjectCodePath(code: string): string {
  return `/subjects/${encodeURIComponent(code)}`;
}

/**
 * A subject's canonical path, `/subjects/<code>/<slug>`, such as
 * `/subjects/232/accounting-and-information-systems`. Blank-name retired
 * subjects fall back to their abbreviation (`/subjects/124/ag-lib`).
 */
export function subjectPath(subject: {
  readonly code: string;
  readonly name?: string | undefined;
  readonly abbreviation?: string | undefined;
}): string {
  const base = subjectCodePath(subject.code);
  const label = subjectLabel(subject);
  return label === "" ? base : `${base}/${label}`;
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

/**
 * `slugs` with `added` picked: in place of their own categories', as a course
 * has one value of each, and beside the other categories', which all apply. So
 * picking a list switches or narrows a search, and never widens it.
 */
export function withDesignation(
  slugs: readonly string[],
  added: readonly string[],
): readonly string[] {
  const category = (s: string) => s.split("/", 1)[0];
  const replaced = new Set(added.map(category));
  return [...slugs.filter((s) => !replaced.has(category(s))), ...added];
}

/**
 * A catalog designation's list of courses, the search page filtered to it:
 * `/search?designation=<slug>`, with the API's slug, or several designations'
 * list at once. `keep` is the search
 * page's own filters, which stay (`withDesignation`).
 */
export function designationListPath(
  slug: string | readonly string[],
  keep: readonly (readonly [string, string])[] = [],
): string {
  const params = new URLSearchParams();
  const picked: string[] = [];
  for (const [name, value] of keep) {
    if (name === "designation") {
      picked.push(value);
    } else {
      params.append(name, value);
    }
  }
  for (const value of withDesignation(
    picked,
    typeof slug === "string" ? [slug] : slug,
  )) {
    params.append("designation", value);
  }
  return `/search?${params.toString()}`;
}

/**
 * An address's major as slugs are written, so "Computer Sciences BS" finds
 * `computer-sciences-bs`: lowercase letters and digits joined by dashes,
 * without accents, or empty.
 */
export function majorSlug(segment: string): string {
  return segment
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** A major's page: `/majors/<slug>`, with the program's slug. */
export function majorPath(slug: string): string {
  return `/majors/${slug}`;
}
