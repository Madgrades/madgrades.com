import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import {
  isCode,
  isCurrentPath,
  prerequisitesPath,
  urlLabel,
} from "../../domain/url/entity-path.ts";

/** What a prerequisites URL leads to. */
export type PrerequisitesRoute =
  | { readonly kind: "not-found" }
  | { readonly kind: "moved"; readonly location: string }
  | { readonly kind: "ready"; readonly view: PrerequisitesView };

/**
 * Loads `/courses/<segment>/<label>/prerequisites`. Only a course code is
 * looked up; a retired code or any label but the title's moves to the
 * current URL, as course pages do. A course without a prerequisites page
 * is not found.
 */
export async function loadPrerequisites(
  api: Pick<VisitorApi, "coursePrerequisites">,
  segment: string,
  label: string,
  search: string,
): Promise<PrerequisitesRoute> {
  if (!isCode(segment)) {
    return { kind: "not-found" };
  }
  const view = await api.coursePrerequisites(segment.toLowerCase());
  if (view === undefined) {
    return { kind: "not-found" };
  }
  const { course } = view;
  if (!isCurrentPath(segment, label, course.code, urlLabel(course.title))) {
    return { kind: "moved", location: `${prerequisitesPath(course)}${search}` };
  }
  return { kind: "ready", view };
}
