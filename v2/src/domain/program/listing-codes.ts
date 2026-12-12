/**
 * A Guide listing's codes, one per subject: `B M E/MED PHYS 619` is
 * `B M E 619` and `MED PHYS 619`, as course cards show cross-listings.
 */
export function listingCodes(listing: string): readonly string[] {
  const match = /^(.*\S)\s+(\d{1,3})$/.exec(listing.trim());
  if (match === null) {
    return [listing];
  }
  const [, subjects = "", number = ""] = match;
  return subjects
    .split("/")
    .map((subject) => subject.trim())
    .filter((subject) => subject !== "")
    .map((subject) => `${subject} ${number}`);
}
