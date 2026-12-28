import { listingSubject } from "./checklist.ts";

/**
 * Listings shortened as the Guide prints a list: a listing in the same
 * subject as the one before it shows only its number, so `COMP SCI 300,
 * COMP SCI 320` reads `COMP SCI 300, 320`.
 */
export function shortListings(listings: readonly string[]): readonly string[] {
  return listings.map((listing, index) => {
    const before = listings[index - 1];
    const subject = listingSubject(listing);
    return before !== undefined &&
      subject !== "" &&
      listingSubject(before) === subject
      ? listing.slice(subject.length + 1)
      : listing;
  });
}
