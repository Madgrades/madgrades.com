/**
 * Words to search for from a missing major's URL slug: its name without the
 * degree and school, so "biology-bs-l-s" searches "biology". A degree is a
 * short word starting with b, such as ba, bs or bba, after the first word.
 */
export function searchWords(slug: string): string {
  const words = slug.split("-").filter((word) => word !== "");
  const degree = words.findIndex(
    (word, index) => index > 0 && /^b[a-z]{1,3}$/.test(word),
  );
  return (degree === -1 ? words : words.slice(0, degree)).join(" ");
}
