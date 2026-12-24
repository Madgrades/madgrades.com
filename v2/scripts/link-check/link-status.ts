// How the outbound link check judges each answer and what it writes in the
// dead-links issue. Pure: the check does the requests.

/** What one outbound URL answered, after redirects. */
export type Probe =
  | { readonly kind: "answered"; readonly status: number }
  | { readonly kind: "unreachable"; readonly reason: string };

/**
 * Whether a HEAD answer means the server refuses HEAD rather than the page
 * being gone, so the check asks again with GET.
 */
export function refusesHead(status: number): boolean {
  return status === 403 || status === 405 || status === 501;
}

/**
 * Whether an answer means the link is dead: a 4xx or 5xx, or no answer. A
 * 403 isn't: a site that challenges bots answers it while it works in a
 * browser.
 */
export function isDead(probe: Probe): boolean {
  return (
    probe.kind === "unreachable" ||
    (probe.status >= 400 && probe.status !== 403)
  );
}

/** How a probe reads in the log and the issue. */
export function describeProbe(probe: Probe): string {
  return probe.kind === "answered"
    ? String(probe.status)
    : `no answer (${probe.reason})`;
}

/** A link that failed, with a page it appeared on. */
export interface DeadLink {
  readonly url: string;
  readonly probe: Probe;
  readonly page: string;
}

/** A page of the site the check could not load, so its links went unchecked. */
export interface UnloadedPage {
  readonly page: string;
  readonly probe: Probe;
}

/** The body of the "Dead outbound links" issue for one run. */
export function deadLinksIssueBody(run: {
  readonly dead: readonly DeadLink[];
  readonly unloaded: readonly UnloadedPage[];
  readonly checked: number;
  readonly pages: number;
  readonly site: string;
  readonly runUrl: string | undefined;
}): string {
  const lines = [
    `The daily outbound link check (\`.github/workflows/outbound-links.yml\`) found ${String(run.dead.length)} of ${String(run.checked)} outbound links dead on ${String(run.pages)} pages of ${run.site}.`,
    "",
    "Fix or remove each link where the site renders it. The check updates this issue on each failing run and closes it once every link answers.",
    "",
  ];
  if (run.dead.length > 0) {
    lines.push("## Dead links", "");
    for (const link of run.dead) {
      lines.push(
        `- ${link.url}: ${describeProbe(link.probe)}, on ${link.page}`,
      );
    }
    lines.push("");
  }
  if (run.unloaded.length > 0) {
    lines.push("## Pages the check could not load", "");
    for (const page of run.unloaded) {
      lines.push(`- ${page.page}: ${describeProbe(page.probe)}`);
    }
    lines.push("");
  }
  if (run.runUrl !== undefined) {
    lines.push(`Last run: ${run.runUrl}`);
  }
  return lines.join("\n");
}

/** Where a redirect answer sends the next request, if it is one. */
export function redirectTarget(
  status: number,
  location: string | null,
  current: URL,
): URL | undefined {
  if (status < 300 || status > 399 || location === null) {
    return undefined;
  }
  return URL.parse(location, current) ?? undefined;
}

/**
 * The dead links an open issue lists, so a run checks them again even when
 * its sample misses their pages, and closes the issue only once they answer.
 */
export function listedDeadLinks(
  body: string,
): { readonly url: string; readonly page: string }[] {
  const section = /^## Dead links\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body);
  return [...(section?.[1] ?? "").matchAll(/^- (\S+): .*, on (\S+)$/gm)].map(
    ([, url = "", page = ""]) => ({ url, page }),
  );
}
