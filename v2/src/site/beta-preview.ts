/**
 * Public beta preview routing for `beta.madgrades.com`.
 *
 * The beta bar shows only on the deployment whose `SITE_ORIGIN` is
 * `https://beta.madgrades.com` (and locally with `?beta=1` for development
 * and tests). Production (`madgrades.com`) and internal staging
 * (`staging.madgrades.com`) never show beta chrome.
 */

export const betaHostname = "beta.madgrades.com";
export const classicOrigin = "https://madgrades.com";
export const betaFeedbackHref =
  "mailto:hello@madgrades.com?subject=Madgrades%20Beta%20Feedback";

const localPreviewHosts = new Set(["localhost", "127.0.0.1"]);

/**
 * Whether this request should render the public beta preview bar.
 *
 * The deployment's own origin decides, not the request: behind the proxy
 * Astro builds `url` from a server-controlled `localhost` host, as no
 * `security.allowedDomains` are configured, so the request's hostname never
 * says which site served it. A local server or a dev build also accepts
 * `?beta=1` so developers and hermetic e2e specs can see the bar.
 */
export function isBetaPreview(
  siteOrigin: string,
  url: URL,
  isDev: boolean,
): boolean {
  const siteHost = URL.parse(siteOrigin)?.hostname.toLowerCase();
  if (siteHost === betaHostname) {
    return true;
  }
  if (isDev || (siteHost !== undefined && localPreviewHosts.has(siteHost))) {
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
 * The equivalent URL on classic `madgrades.com` for the current page, with
 * `variant=classic`: madgrades.com's front door would otherwise serve the
 * new variant to a visitor who opted in, so the parameter switches their
 * choice to classic before the page loads (docs/DEPLOYMENT.md).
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
  const target = new URL(classicPage(url, options));
  target.searchParams.set("variant", "classic");
  return target.href;
}

function classicPage(url: URL, options?: ClassicUrlOptions): string {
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
