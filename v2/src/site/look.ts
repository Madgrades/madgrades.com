/**
 * The site's look. "parity" matches today's site and is what visitors get;
 * "clean" is a trial styled like the API's account pages, picked only in
 * development with `?theme=clean` (remembered in a cookie).
 */
export type Look = "parity" | "clean";

export const lookCookie = "madgrades-look";

/** The look a request asks for: the query first, then the cookie. */
export function lookFor(
  query: string | null,
  cookie: string | undefined,
): Look {
  const asked = query ?? cookie;
  return asked === "clean" ? "clean" : "parity";
}
