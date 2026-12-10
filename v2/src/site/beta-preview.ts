/**
 * Public beta preview routing for `beta.madgrades.com`.
 *
 * The beta bar shows only on `beta.madgrades.com` (and locally with `?beta=1`
 * for development and tests). Production (`madgrades.com`) and internal
 * staging (`staging.madgrades.com`) never show beta chrome.
 */

export const betaHostname = "beta.madgrades.com";
export const classicOrigin = "https://madgrades.com";
export const betaFeedbackHref =
  "mailto:hello@madgrades.com?subject=Madgrades%20Beta%20Feedback";

const localPreviewHosts = new Set(["localhost", "127.0.0.1"]);

/**
 * Whether this request should render the public beta preview bar.
 *
 * Only `beta.madgrades.com` enables it unconditionally. Local hosts and dev
 * builds also accept `?beta=1` so developers and hermetic e2e specs can
 * inspect and test the beta bar without touching production or staging.
 */
export function isBetaPreview(url: URL, isDev: boolean): boolean {
  const host = url.hostname.toLowerCase();
  if (host === betaHostname) {
    return true;
  }
  if (isDev || localPreviewHosts.has(host)) {
    return url.searchParams.get("beta") === "1";
  }
  return false;
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ClassicUrlOptions {
  /** Legacy UUID for the current course page, when on `/courses/<code>`. */
  readonly courseUuid?: string | undefined;
  /** Legacy UUID for the compared course, when `?compareWith=<code>` is active. */
  readonly compareWithUuid?: string | undefined;
}

/**
 * The equivalent URL on classic `madgrades.com` for the current page.
 *
 * Classic v1 only serves `/`, `/search`, `/explore`, `/about`, and
 * `/courses/<uuid>`. Course pages map to the course's legacy UUID (or fall
 * back to `/` when none is available); v2-only routes such as `/terms`,
 * `/shortlist`, `/subjects`, `/instructors`, and `/privacy` fall back to `/`.
 */
export function classicSiteUrl(
  url: URL,
  options?: ClassicUrlOptions,
): string {
  const { pathname } = url;

  if (
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/search" ||
    pathname === "/explore" ||
    pathname.startsWith("/explore/")
  ) {
    const target = new URL(pathname + url.search, classicOrigin);
    target.searchParams.delete("beta");
    return target.href;
  }

  if (pathname.startsWith("/courses/")) {
    const firstSegment = pathname.slice("/courses/".length).split("/")[0] ?? "";
    const uuid =
      options?.courseUuid !== undefined && uuidPattern.test(options.courseUuid)
        ? options.courseUuid.toLowerCase()
        : uuidPattern.test(firstSegment)
          ? firstSegment.toLowerCase()
          : undefined;
    if (uuid === undefined) {
      return `${classicOrigin}/`;
    }
    const target = new URL(`/courses/${uuid}${url.search}`, classicOrigin);
    target.searchParams.delete("beta");
    if (target.searchParams.has("compareWith")) {
      if (
        options?.compareWithUuid !== undefined &&
        uuidPattern.test(options.compareWithUuid)
      ) {
        target.searchParams.set(
          "compareWith",
          options.compareWithUuid.toLowerCase(),
        );
      } else if (!uuidPattern.test(target.searchParams.get("compareWith") ?? "")) {
        target.searchParams.delete("compareWith");
      }
    }
    return target.href;
  }

  return `${classicOrigin}/`;
}
