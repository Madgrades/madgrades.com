const MAX_FILENAME_LENGTH = 80;

/**
 * Turns a single label into a lowercase ASCII hyphenated segment.
 */
export function slugifySegment(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Builds a clean, self-describing filename stem (without extension) from one
 * or more parts such as a course code, instructor name, term, or chart type.
 */
export function buildDownloadStem(
  parts: readonly (string | undefined)[],
  fallback = "madgrades-chart",
): string {
  const joined = parts
    .map((part) => slugifySegment(part ?? ""))
    .filter((part) => part !== "")
    .join("-");
  const collapsed = joined.replace(/-+/g, "-").replace(/^-+|-+$/g, "");
  if (collapsed === "") {
    return fallback;
  }
  if (collapsed.length <= MAX_FILENAME_LENGTH) {
    return collapsed;
  }
  const truncated = collapsed.slice(0, MAX_FILENAME_LENGTH).replace(/-+$/, "");
  return truncated === "" ? fallback : truncated;
}
