/**
 * The cookie our automated checks put their check key in. The site forwards
 * it to the API, which counts the check's calls in a bucket of their own
 * rather than the budget of the visitors on the check's network
 * (docs/TESTING.md, Checks against the beta). A cookie rather than a
 * header, so a browser sends it only to the site.
 */
export const checkCookie = "madgrades_check";

/** A value the API could hold as a key: visible ASCII, not too long. */
const sendable = /^[\x21-\x7e]{1,256}$/;

/** The check key in a request's `Cookie` header, if it has one. */
export function checkKeyFromCookies(
  cookies: string | null,
): string | undefined {
  for (const cookie of cookies?.split(";") ?? []) {
    const [name, ...value] = cookie.trim().split("=");
    if (name === checkCookie) {
      const key = value.join("=");
      return sendable.test(key) ? key : undefined;
    }
  }
  return undefined;
}
