// Finds dead outbound links: loads a seeded sample of about 200 of a
// deployed site's course, prerequisites, major, subject and instructor
// pages, with every Labs experiment on, collects each distinct link to a
// host outside Madgrades, and requests each one with HEAD (GET when HEAD is
// refused). Every request, the site's pages included, waits a second after
// the last one, redirect hops too. guide.wisc.edu is never requested, not
// even through a redirect.
//
// Exits 1 when a link answers 4xx (403 aside) or 5xx or not at all, or a page would not
// load, and with --report writes the dead-links issue's body to that file.
// The daily workflow .github/workflows/outbound-links.yml runs it.
//
// Usage: node scripts/link-check.ts [--site <origin>] [--pages <n>]
//   [--seed <n>] [--report <file>] [--recheck <issue body file>]
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { flagRegistry } from "../src/site/flags/flag-registry.ts";
import { labsCookieName } from "../src/site/flags/flag-evaluation.ts";
import { checkHeaders } from "./check-identity.ts";
import {
  deadLinksIssueBody,
  describeProbe,
  isDead,
  listedDeadLinks,
  redirectTarget,
  refusesHead,
  type DeadLink,
  type Probe,
  type UnloadedPage,
} from "./link-check/link-status.ts";
import {
  addOutboundLinks,
  anchorHrefs,
  isExcludedHost,
  outboundUrl,
  type OutboundLink,
} from "./link-check/outbound-links.ts";
import {
  defaultQuotas,
  everyLabsExperiment,
  linkCheckUserAgent,
  nextPage,
  noneLoaded,
  pageKind,
  pageKinds,
  sitemapSubjectPaths,
  type Loaded,
  type PageKind,
} from "./link-check/page-sample.ts";
import { seededRandom } from "./url-parity/cases.ts";

const { values } = parseArgs({
  options: {
    site: { type: "string", default: "https://madgrades.com" },
    pages: { type: "string", default: "200" },
    // A new sample each day by default, so the daily runs cover more pages.
    seed: {
      type: "string",
      default: String(Math.floor(Date.now() / 86_400_000)),
    },
    report: { type: "string" },
    // The open issue's body, whose dead links are checked again.
    recheck: { type: "string" },
  },
});
const site = new URL(values.site);
const pageCount = Number(values.pages);
const seed = Number(values.seed);
if (!Number.isInteger(pageCount) || pageCount < 1 || !Number.isInteger(seed)) {
  console.error("--pages and --seed take whole numbers");
  process.exit(2);
}

const interval = 1000;
const timeout = 20_000;
let lastRequest = 0;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One request, at least a second after the last, retried while it answers 429. */
async function requestOnce(
  url: URL,
  init: { method: "GET" | "HEAD"; headers: Record<string, string> },
): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, lastRequest + interval - Date.now()));
    lastRequest = Date.now();
    const response = await fetch(url, {
      ...init,
      headers: { ...init.headers, "user-agent": linkCheckUserAgent },
      redirect: "manual",
      signal: AbortSignal.timeout(timeout),
    });
    if (response.status !== 429 || attempt === 3) {
      return response;
    }
    await response.body?.cancel();
    const wait = Number(response.headers.get("retry-after") ?? "");
    await sleep(
      Math.min(Number.isFinite(wait) && wait > 0 ? wait : 10, 60) * 1000,
    );
  }
}

const maxRedirects = 10;

/**
 * A request that follows redirects one paced hop at a time, so a chain
 * keeps to the rate too, and stops at a redirect `follow` refuses, which is
 * its answer.
 */
async function request(
  url: URL,
  init: { method: "GET" | "HEAD"; headers: Record<string, string> },
  follow: (next: URL) => boolean,
): Promise<Response> {
  let current = url;
  for (let hop = 0; ; hop++) {
    const response = await requestOnce(current, init);
    const next = redirectTarget(
      response.status,
      response.headers.get("location"),
      current,
    );
    if (next === undefined || hop === maxRedirects || !follow(next)) {
      return response;
    }
    await response.body?.cancel();
    current = next;
  }
}

function unreachable(error: unknown): Probe {
  const cause = error instanceof Error ? error.cause : undefined;
  const reason =
    cause instanceof Error
      ? cause.message
      : error instanceof Error
        ? error.message
        : String(error);
  return { kind: "unreachable", reason };
}

const siteHeaders = {
  cookie: `${checkHeaders().cookie ?? ""}; ${labsCookieName}=${everyLabsExperiment(flagRegistry)}`,
};

/** A page of the site: its HTML, or what it answered instead. */
async function loadPage(
  path: string,
): Promise<
  { kind: "loaded"; html: string } | { kind: "failed"; probe: Probe }
> {
  try {
    // Only the site's own redirects: another host's page is not this site's.
    const response = await request(
      new URL(path, site),
      { method: "GET", headers: siteHeaders },
      (next) => next.host === site.host,
    );
    if (!response.ok) {
      await response.body?.cancel();
      return {
        kind: "failed",
        probe: { kind: "answered", status: response.status },
      };
    }
    return { kind: "loaded", html: await response.text() };
  } catch (error) {
    return { kind: "failed", probe: unreachable(error) };
  }
}

/**
 * What an outbound URL answers: HEAD, or GET when HEAD is refused. A
 * redirect to an excluded host is not followed and counts as the answer.
 */
async function probeOnce(url: string): Promise<Probe> {
  const follow = (next: URL) => !isExcludedHost(next.hostname);
  try {
    const head = await request(
      new URL(url),
      { method: "HEAD", headers: {} },
      follow,
    );
    await head.body?.cancel();
    if (!refusesHead(head.status)) {
      return { kind: "answered", status: head.status };
    }
    const get = await request(
      new URL(url),
      { method: "GET", headers: {} },
      follow,
    );
    await get.body?.cancel();
    return { kind: "answered", status: get.status };
  } catch (error) {
    return unreachable(error);
  }
}

/** A probe, tried once more after a pause when nothing answered. */
async function probe(url: string): Promise<Probe> {
  const first = await probeOnce(url);
  if (first.kind === "answered") {
    return first;
  }
  // A dropped connection or DNS blip is common and passes; a dead host
  // fails both times.
  await sleep(5000);
  return probeOnce(url);
}

// Load the pages, following the site's own links to find more of each kind.
const random = seededRandom(seed);
const frontier = new Map<PageKind, string[]>(
  pageKinds.map((kind) => [kind, []]),
);
const seen = new Set<string>();
const discover = (paths: readonly string[]) => {
  for (const path of paths) {
    const kind = pageKind(path);
    if (kind !== undefined && !seen.has(path)) {
      seen.add(path);
      frontier.get(kind)?.push(path);
    }
  }
};
const unloaded: UnloadedPage[] = [];
let outbound = new Map<string, OutboundLink>();
let loaded: Loaded = noneLoaded;
let pagesLoaded = 0;

const visit = async (path: string): Promise<boolean> => {
  const page = await loadPage(path);
  const url = new URL(path, site);
  if (page.kind === "failed") {
    unloaded.push({ page: url.href, probe: page.probe });
    console.log(`page  ${describeProbe(page.probe)}  ${url.href}`);
    return false;
  }
  pagesLoaded++;
  outbound = addOutboundLinks(outbound, url, page.html);
  discover(
    anchorHrefs(page.html).flatMap((href) => {
      const target = URL.parse(href, url);
      return target?.host === site.host ? [target.pathname] : [];
    }),
  );
  return true;
};

console.log(
  `Loading ${String(pageCount)} pages of ${site.origin} (seed ${String(seed)})`,
);
const sitemap = await loadPage("/sitemap.xml");
if (sitemap.kind === "failed") {
  unloaded.push({
    page: new URL("/sitemap.xml", site).href,
    probe: sitemap.probe,
  });
} else {
  discover(sitemapSubjectPaths(sitemap.html));
}
// The home page and the majors list hold links no entity page has, and the
// list is where major pages are found.
for (const path of ["/", "/majors"]) {
  await visit(path);
}
for (let picked = 0; picked < pageCount; picked++) {
  const next = nextPage(frontier, loaded, defaultQuotas, random);
  if (next === undefined) {
    break;
  }
  frontier.set(
    next.kind,
    (frontier.get(next.kind) ?? []).filter((path) => path !== next.path),
  );
  if (await visit(next.path)) {
    loaded = { ...loaded, [next.kind]: loaded[next.kind] + 1 };
  }
  if ((picked + 1) % 25 === 0) {
    console.log(`  ${String(picked + 1)}/${String(pageCount)} pages`);
  }
}
console.log(
  `Loaded ${String(pagesLoaded)} pages (${pageKinds.map((kind) => `${String(loaded[kind])} ${kind}`).join(", ")}); ${String(outbound.size)} distinct outbound links`,
);

// The links the open issue lists are checked again whether or not today's
// sample found them, so the issue closes only once they answer.
if (values.recheck !== undefined) {
  for (const link of listedDeadLinks(readFileSync(values.recheck, "utf8"))) {
    const url = outboundUrl(link.url, site);
    if (url !== undefined && !outbound.has(url)) {
      outbound.set(url, { url, page: link.page });
    }
  }
}

// Check each outbound link once.
const dead: DeadLink[] = [];
for (const link of outbound.values()) {
  const result = await probe(link.url);
  console.log(
    `${isDead(result) ? "DEAD" : "ok  "}  ${describeProbe(result)}  ${link.url}`,
  );
  if (isDead(result)) {
    dead.push({ url: link.url, probe: result, page: link.page });
  }
}
console.log(
  `${String(dead.length)} of ${String(outbound.size)} outbound links dead; ${String(unloaded.length)} pages would not load`,
);

if (dead.length > 0 || unloaded.length > 0) {
  if (values.report !== undefined) {
    const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
    writeFileSync(
      values.report,
      deadLinksIssueBody({
        dead,
        unloaded,
        checked: outbound.size,
        pages: pagesLoaded,
        site: site.origin,
        runUrl:
          GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID
            ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
            : undefined,
      }),
    );
  }
  process.exitCode = 1;
}
