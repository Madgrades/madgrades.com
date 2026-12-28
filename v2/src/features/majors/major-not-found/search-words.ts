/** A degree, or a kind of program, which a slug ends its name with. */
const afterName = /^(?:b[a-z]{1,3}|jb[as]|certificate|minor)$/;

/**
 * Words to search for from a missing major's URL slug: its name without the
 * degree and school, so "biology-bs-l-s" searches "biology". The first word
 * is always kept.
 */
export function searchWords(slug: string): string {
  const words = slug.split("-").filter((word) => word !== "");
  const end = words.findIndex(
    (word, index) => index > 0 && afterName.test(word),
  );
  return (end === -1 ? words : words.slice(0, end)).join(" ");
}
