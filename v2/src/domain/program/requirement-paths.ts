import type { RequirementGroup } from "./major.ts";
import { cleaned } from "./guide-text.ts";
import { isSummary } from "./requirement-summary.ts";

/** Section headings that name one path of several: `Fusion Plasma Focus Area`. */
const pathWords =
  /\b(?:focus|emphasis|track|pathway|concentration)$|\bfocus area$|^focus areas\b|\boption [A-Z] \(/i;

/** `Students must complete 1 of 3 focus areas: …`, which offers the paths. */
const pathChoice =
  /\b(?:one|1|either|select an?|choose an?)\b.*\b(?:focus areas?|emphas[ei]s|tracks?|pathways?|depth (?:areas?|categor))|\beither option\b/i;

/** A summary's row for the paths: `Focus Area Electives`, 22 credits. */
const pathRow = /\b(?:focus areas?|emphas[ei]s|tracks?|pathways?)\b/i;

/** A heading's letters, so `Research & Development` is `Research and …`. */
const letters = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z]/g, "");

/**
 * The sections that may be alternatives, though nothing the page shows says
 * so. `shown` are the groups on the page, `groups` all of them.
 */
export function pathSections<Section extends { readonly raw: string }>(
  groups: readonly RequirementGroup[],
  shown: readonly RequirementGroup[],
  sections: readonly Section[],
): readonly Section[] {
  if (
    shown.some(
      (group) => group.lines.length === 0 && pathChoice.test(group.label),
    )
  ) {
    return [];
  }
  const named = sections.filter((section) =>
    pathWords.test(cleaned(section.raw)),
  );
  if (named.length > 1) {
    return named;
  }
  // Engineering Physics heads its focus areas with their names alone. Its
  // summary has a row for focus areas, and none for those names.
  const rows = groups
    .filter((group) => isSummary(group))
    .map((group) => group.label);
  if (!rows.some((row) => pathRow.test(row))) {
    return [];
  }
  // "RESEARCH AND DEVELOPMENT/SENIOR THESIS: Senior Thesis" is a part of what
  // its heading in capitals asks of everyone.
  const unlisted = (section: Section) =>
    !/^[^a-z]*[A-Z]{2}[^a-z]*(?::|$)/.test(section.raw) &&
    !rows.some((row) => letters(row).includes(letters(section.raw)));
  const sideBySide = sections.filter(
    (section, index) =>
      unlisted(section) &&
      [sections[index - 1], sections[index + 1]].some(
        (other) => other !== undefined && unlisted(other),
      ),
  );
  return sideBySide;
}
