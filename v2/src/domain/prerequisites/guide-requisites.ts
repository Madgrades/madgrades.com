/** Where the Guide printed the requirement. */
export interface GuideCitation {
  /** Such as `2026-27`. */
  readonly academicYear: string;
  /**
   * Madgrades' archived copy, which doesn't change, and the one link: the
   * Guide no longer serves its own PDFs.
   */
  readonly archiveUrl: string;
  /** The PDF's page, from 1, when known. */
  readonly page: number | undefined;
}

/** What the newest Guide prints as a course's requisites. */
export type GuideRequisites =
  /** Its exact words, exclusions included. */
  | {
      readonly kind: "stated";
      readonly text: string;
      readonly citation: GuideCitation | undefined;
    }
  /** It prints "None". */
  | { readonly kind: "none"; readonly citation: GuideCitation | undefined }
  /** It doesn't print the course. */
  | { readonly kind: "not-in-guide" };

/** Where the Guide printed a course's requisites, if it did. */
export function guideCitation(
  requisites: GuideRequisites | undefined,
): GuideCitation | undefined {
  return requisites === undefined || requisites.kind === "not-in-guide"
    ? undefined
    : requisites.citation;
}

/** Two academic years, in term codes: a code is its year times 10 plus its season. */
const recentTerms = 20;

/**
 * Whether a course page has a Requisites section. The Guide leaves out
 * thousands of courses taught long ago, where saying so would only be
 * noise; one offered in the last two years says its requisites are unknown,
 * so its silence isn't read as "none".
 */
export function showsRequisites(
  requisites: GuideRequisites,
  newestTermCode: number | undefined,
  latestTermCode: number | undefined,
): boolean {
  return (
    requisites.kind !== "not-in-guide" ||
    (newestTermCode !== undefined &&
      latestTermCode !== undefined &&
      newestTermCode >= latestTermCode - recentTerms)
  );
}
