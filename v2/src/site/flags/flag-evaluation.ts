import {
  flagNamePattern,
  type FlagDefinition,
  type FlagName,
} from "./flag-registry.ts";
import {
  usableFlagKey,
  verifyOwnerCookie,
  type OwnerSession,
} from "./flag-signing.ts";

/** The labs cookie: the labs experiments a visitor turned on at /labs. */
export const labsCookieName = "mg_labs";

/** A year, like the site's other preference cookies. */
export const labsCookieSeconds = 365 * 24 * 60 * 60;

/** MADGRADES_FLAGS_OFF, parsed: flags forced off until the next restart. */
export type KillSwitch =
  | { readonly kind: "none" }
  /** `*`: every flag off, launched ones included. */
  | { readonly kind: "all" }
  | { readonly kind: "names"; readonly names: ReadonlySet<string> };

/** What the server knows from its environment. */
export interface FlagSettings {
  readonly registry: readonly FlagDefinition[];
  /** MADGRADES_FLAG_KEY; without it no internal flag can be on. */
  readonly key: string | undefined;
  readonly killSwitch: KillSwitch;
}

/** What one request carries that flags depend on. */
export interface FlagRequest {
  readonly userAgent: string | null;
  readonly ownerCookie: string | undefined;
  readonly labsCookie: string | undefined;
  readonly nowSeconds: number;
}

/** The flags for one request, in `Astro.locals.flags`. */
export interface FlagState {
  /** Every flag on for this request, launched ones included. */
  readonly on: ReadonlySet<string>;
  /**
   * The flags on for this visitor alone (internal and labs), sorted. When
   * any is, the page is theirs: private, noindex and counted on the
   * footer's Labs link.
   */
  readonly optedIn: readonly string[];
  /** The owner's verified cookie, which opens /flags. */
  readonly owner: OwnerSession | undefined;
}

/** No flag on: tests, and pages rendered outside a request. */
export const noFlags: FlagState = {
  on: new Set(),
  optedIn: [],
  owner: undefined,
};

/** Whether a flag is on for this request. */
export function isFlagOn(flags: FlagState, name: FlagName): boolean {
  return flags.on.has(name);
}

/**
 * Whether a flag is on for everyone, crawlers included, rather than only for
 * this visitor. The sitemap, llms.txt and the menus ask this, so launching a
 * flag or killing it changes them with no other edit.
 */
export function isLaunched(flags: FlagState, name: FlagName): boolean {
  return flags.on.has(name) && !flags.optedIn.includes(name);
}

/**
 * Substrings of crawlers' user agents, lowercase.
 * Crawlers get no opt-in flag whatever cookies they send, so nothing behind
 * a flag is indexed before launch.
 */
const crawlerAgents = [
  "bot",
  "crawl",
  "spider",
  "slurp",
  "facebookexternalhit",
  "mediapartners-google",
  "google-inspectiontool",
  "googleother",
  "chatgpt-user",
  "claude-user",
  "perplexity-user",
  "whatsapp",
  "embedly",
  "bingpreview",
];

export function isCrawler(userAgent: string | null): boolean {
  // Cubot is a phone maker, so its name alone doesn't make a crawler.
  const agent = (userAgent?.toLowerCase() ?? "").replaceAll("cubot", "");
  return crawlerAgents.some((name) => agent.includes(name));
}

/**
 * MADGRADES_FLAGS_OFF: flag names separated by commas, or `*` for all.
 * `unknown` lists names no flag has, for a warning at startup; they are
 * ignored rather than stopping the server, since the switch exists for
 * emergencies.
 */
export function parseKillSwitch(
  value: string | undefined,
  registry: readonly FlagDefinition[],
): { killSwitch: KillSwitch; unknown: string[] } {
  const names = (value ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
  if (names.includes("*")) {
    return { killSwitch: { kind: "all" }, unknown: [] };
  }
  const known = new Set(registry.map((flag) => flag.name));
  return {
    killSwitch:
      names.length === 0
        ? { kind: "none" }
        : { kind: "names", names: new Set(names) },
    unknown: names.filter((name) => !known.has(name)),
  };
}

/** Whether the kill switch forces this flag off. */
export function isKilled(killSwitch: KillSwitch, name: string): boolean {
  switch (killSwitch.kind) {
    case "none":
      return false;
    case "all":
      return true;
    case "names":
      return killSwitch.names.has(name);
  }
}

/** The labs cookie's names, joined by `_` (flag names never hold one). */
export function parseLabsCookie(value: string | undefined): string[] {
  return (value ?? "").split("_").filter((name) => flagNamePattern.test(name));
}

export function formatLabsCookie(names: readonly string[]): string {
  return [...new Set(names)].sort().join("_");
}

/**
 * The flags on for one request. Launched flags are on for everyone;
 * internal ones only with a genuine owner cookie that names them; labs ones
 * only for visitors who opted in. Crawlers get launched flags only, and the
 * kill switch beats everything.
 */
export function evaluateFlags(
  settings: FlagSettings,
  request: FlagRequest,
): FlagState {
  const crawler = isCrawler(request.userAgent);
  const key = usableFlagKey(settings.key);
  const owner =
    crawler || key === undefined || request.ownerCookie === undefined
      ? undefined
      : verifyOwnerCookie(key, request.ownerCookie, request.nowSeconds);
  const ownerNames = new Set(owner?.names ?? []);
  const labsNames = new Set(crawler ? [] : parseLabsCookie(request.labsCookie));
  const on = new Set<string>();
  const optedIn: string[] = [];
  for (const flag of settings.registry) {
    if (isKilled(settings.killSwitch, flag.name)) {
      continue;
    }
    switch (flag.stage.kind) {
      case "launched":
        on.add(flag.name);
        break;
      case "internal":
        if (ownerNames.has(flag.name)) {
          on.add(flag.name);
          optedIn.push(flag.name);
        }
        break;
      case "labs":
        if (labsNames.has(flag.name)) {
          on.add(flag.name);
          optedIn.push(flag.name);
        }
        break;
    }
  }
  return { on, optedIn: optedIn.sort(), owner };
}
