// Which of the site's own pages the outbound link check loads: a seeded
// sample of each kind of entity page, found by following the site's links
// from the sitemap's subjects and the majors list. Pure: the check does the
// fetching and feeds each page's links back in.
import { isCode } from "../../src/domain/url/entity-path.ts";
import { formatLabsCookie } from "../../src/site/flags/flag-evaluation.ts";

/** The kinds of page the check samples. */
export const pageKinds = [
  "subject",
  "course",
  "prerequisites",
  "instructor",
  "major",
] as const;

export type PageKind = (typeof pageKinds)[number];

/** How many pages of each kind make the default sample of 200. */
export const defaultQuotas: Readonly<Record<PageKind, number>> = {
  subject: 40,
  course: 60,
  prerequisites: 35,
  instructor: 40,
  major: 25,
};

/**
 * The kind of a site path, or undefined for any other page (lists, about,
 * a course's Markdown copy). Query strings are not part of a path.
 */
export function pageKind(path: string): PageKind | undefined {
  const parts = path.split("/").slice(1);
  if (parts.some((part) => part === "" || part.includes("."))) {
    return undefined;
  }
  const [section, first, second, third] = parts;
  switch (section) {
    case "subjects":
      return first !== undefined && /^\d+$/.test(first) && parts.length <= 3
        ? "subject"
        : undefined;
    case "courses":
      if (first === undefined) {
        return undefined;
      }
      if (second === "prerequisites" && third === undefined) {
        return "prerequisites";
      }
      if (third === "prerequisites" && parts.length === 4) {
        return "prerequisites";
      }
      return parts.length <= 3 && second !== "prerequisites"
        ? "course"
        : undefined;
    // An instructor's letter code, or the employee ID older links use.
    case "instructors":
      return first !== undefined &&
        (isCode(first) || /^\d+$/.test(first)) &&
        parts.length <= 3
        ? "instructor"
        : undefined;
    case "majors":
      return first !== undefined && parts.length === 2 ? "major" : undefined;
    default:
      return undefined;
  }
}

/** Pages found but not loaded yet, by kind, in the order they were found. */
export type Frontier = ReadonlyMap<PageKind, readonly string[]>;

/** How many pages of each kind were loaded. */
export type Loaded = Readonly<Record<PageKind, number>>;

export const noneLoaded: Loaded = {
  subject: 0,
  course: 0,
  prerequisites: 0,
  instructor: 0,
  major: 0,
};

/**
 * The next page to load: from the kind furthest below its quota that has
 * pages waiting, a seeded pick among them. Once every kind with pages
 * waiting has met its quota, the sample tops up from them the same way, so
 * a kind with few pages does not shrink the sample. Undefined when nothing
 * is waiting.
 */
export function nextPage(
  frontier: Frontier,
  loaded: Loaded,
  quotas: Readonly<Record<PageKind, number>>,
  random: () => number,
): { readonly kind: PageKind; readonly path: string } | undefined {
  const waiting = pageKinds.filter(
    (kind) => (frontier.get(kind)?.length ?? 0) > 0,
  );
  const under = waiting.filter((kind) => loaded[kind] < quotas[kind]);
  const share = (kind: PageKind) => loaded[kind] / Math.max(quotas[kind], 1);
  const kind = (under.length > 0 ? under : waiting).reduce<
    PageKind | undefined
  >(
    (best, candidate) =>
      best === undefined || share(candidate) < share(best) ? candidate : best,
    undefined,
  );
  if (kind === undefined) {
    return undefined;
  }
  const paths = frontier.get(kind) ?? [];
  const path = paths[Math.floor(random() * paths.length)];
  return path === undefined ? undefined : { kind, path };
}

/** The subject pages a sitemap lists, as site paths. */
export function sitemapSubjectPaths(xml: string): string[] {
  const paths: string[] = [];
  for (const [, loc = ""] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = URL.parse(loc.trim())?.pathname;
    if (path !== undefined && pageKind(path) === "subject") {
      paths.push(path);
    }
  }
  return paths;
}

/**
 * The user agent of every request the check makes. It names the check and
 * where it lives, and avoids the words the site takes for a crawler, which
 * would get no Labs pages.
 */
export const linkCheckUserAgent =
  "MadgradesLinkCheck/1.0 (+https://github.com/Madgrades/madgrades.com)";

/** The Labs cookie's value that turns on every Labs experiment, Majors among them. */
export function everyLabsExperiment(
  registry: readonly {
    readonly name: string;
    readonly stage: { readonly kind: string };
  }[],
): string {
  return formatLabsCookie(
    registry
      .filter((flag) => flag.stage.kind === "labs")
      .map((flag) => flag.name),
  );
}
