import type { Subject } from "../../domain/course/course.ts";
import { subjectLabel, subjectPath } from "../../domain/url/entity-path.ts";

/**
 * Where a subject URL moves to (301), or undefined when it is already at its
 * canonical `/subjects/<code>/<slug>` path. Bare `/subjects/<code>` and stale
 * or extra slugs redirect to the canonical path, preserving the query string.
 */
export function movedSubjectUrl(
  url: {
    readonly segment: string;
    readonly label: string;
    readonly search: string;
  },
  subject: Pick<Subject, "code" | "name" | "abbreviation">,
): string | undefined {
  const currentLabel = subjectLabel(subject);
  if (url.segment === subject.code && url.label === currentLabel) {
    return undefined;
  }
  return `${subjectPath(subject)}${url.search}`;
}
