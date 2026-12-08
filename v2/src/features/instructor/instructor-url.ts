import type { Instructor } from "../../domain/course/course.ts";
import {
  instructorPath,
  isCode,
  isCurrentPath,
  urlLabel,
} from "../../domain/url/entity-path.ts";
import { instructorId } from "../../domain/url/url-params.ts";

/**
 * What an instructor URL's first path segment names, as the instructor page
 * method takes it: their code (any case, lowercased), or their employee ID,
 * zero-padded as the API names it, which their URLs used before codes.
 * Undefined for anything else.
 */
export function instructorKey(segment: string): string | undefined {
  return isCode(segment) ? segment.toLowerCase() : instructorId(segment);
}

/**
 * Where an instructor URL moves to (301), or undefined when it's already
 * right: their labelled path when the URL used their ID or anything but
 * their current label. The query is kept.
 */
export function movedInstructorUrl(
  url: {
    readonly segment: string;
    readonly label: string;
    readonly search: string;
  },
  instructor: Pick<Instructor, "code" | "name">,
): string | undefined {
  return isCurrentPath(
    url.segment,
    url.label,
    instructor.code,
    urlLabel(instructor.name),
  )
    ? undefined
    : `${instructorPath(instructor)}${url.search}`;
}
