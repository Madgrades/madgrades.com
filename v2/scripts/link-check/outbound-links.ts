// Which links on a rendered page leave Madgrades, as the URLs the outbound
// link check requests. Pure: the check fetches the pages and passes their
// HTML in.

/**
 * Hosts the check never requests. The Guide answers bots with errors and has
 * its own guard test, so its links are left to that.
 */
const excludedHosts: ReadonlySet<string> = new Set(["guide.wisc.edu"]);

/** An `<a>` start tag, its attributes allowed to quote a `>`. */
const anchorTag = /<a\s((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const hrefAttribute =
  /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;

const namedEntities: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

/** Decodes the character references an attribute value may hold. */
function decodeAttribute(value: string): string {
  return value.replace(
    /&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,
    (whole, name: string) => {
      if (!name.startsWith("#")) {
        return namedEntities[name.toLowerCase()] ?? whole;
      }
      const hex = name[1] === "x" || name[1] === "X";
      const point = Number.parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
      // A reference past the last code point is left as written.
      return point <= 0x10ffff ? String.fromCodePoint(point) : whole;
    },
  );
}

/** Every `<a href>` value in a page, decoded, in document order. */
export function anchorHrefs(html: string): string[] {
  const hrefs: string[] = [];
  for (const [, attributes = ""] of html.matchAll(anchorTag)) {
    const match = hrefAttribute.exec(attributes);
    const value = match?.[1] ?? match?.[2] ?? match?.[3];
    if (value !== undefined) {
      hrefs.push(decodeAttribute(value.trim()));
    }
  }
  return hrefs;
}

/** Whether the check must never request a host, as a URL's hostname. */
export function isExcludedHost(host: string): boolean {
  return excludedHosts.has(host.replace(/\.$/, ""));
}

/** Whether a host is Madgrades: madgrades.com, any subdomain, or the site checked. */
export function isMadgradesHost(host: string, siteHost: string): boolean {
  const name = host.replace(/\.$/, "");
  return (
    name === siteHost ||
    name === "madgrades.com" ||
    name.endsWith(".madgrades.com")
  );
}

/**
 * The URL the check requests for one href on a page, without its fragment;
 * undefined when the link stays on Madgrades, is not http(s) (mailto:, tel:,
 * javascript:) or goes to an excluded host.
 */
export function outboundUrl(href: string, page: URL): string | undefined {
  let url: URL;
  try {
    url = new URL(href, page);
  } catch {
    return undefined;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return undefined;
  }
  if (
    isMadgradesHost(url.hostname, page.hostname) ||
    isExcludedHost(url.hostname)
  ) {
    return undefined;
  }
  url.hash = "";
  return url.href;
}

/** One distinct outbound URL and the first page it was seen on. */
export interface OutboundLink {
  readonly url: string;
  readonly page: string;
}

/**
 * Adds a page's outbound links to those already found, each URL once, keeping
 * the page it was first seen on.
 */
export function addOutboundLinks(
  found: ReadonlyMap<string, OutboundLink>,
  page: URL,
  html: string,
): Map<string, OutboundLink> {
  const next = new Map(found);
  for (const href of anchorHrefs(html)) {
    const url = outboundUrl(href, page);
    if (url !== undefined && !next.has(url)) {
      next.set(url, { url, page: page.href });
    }
  }
  return next;
}
