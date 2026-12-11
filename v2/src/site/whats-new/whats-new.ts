import { termPath } from "../../domain/terms/term-slug.ts";
import { formatDate } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import type { WhatsNewEntry } from "./whats-new-entry.ts";
import { whatsNewMessages as m } from "./whats-new.messages.ts";

/** A highlight with its copy in the request's language. */
export interface ShownHighlight {
  readonly title: string;
  readonly body: string;
  readonly href: string | undefined;
}

/** A changelog entry ready to render, in the request's language. */
export interface ShownEntry {
  readonly id: string;
  /** `YYYY-MM-DD`, for `<time datetime>`. */
  readonly isoDate: string;
  /** The date as readers see it, such as "December 10, 2026". */
  readonly date: string;
  readonly title: string;
  readonly summary: string;
  readonly href: string | undefined;
  readonly highlights: readonly ShownHighlight[];
}

/** The calendar day an entry shipped, at midnight UTC. */
export function entryDay(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** Turns an entry into the text and links a page shows. */
export function showEntry(entry: WhatsNewEntry): ShownEntry {
  const base = {
    id: entry.id,
    isoDate: entry.date,
    date: formatDate(entryDay(entry.date)),
  };
  switch (entry.kind) {
    case "launch":
      return {
        ...base,
        title: t(entry.title),
        summary: t(entry.summary),
        href: undefined,
        highlights: entry.highlights.map((highlight) => ({
          title: t(highlight.title),
          body: t(highlight.body),
          href: highlight.href,
        })),
      };
    case "feature":
      return {
        ...base,
        title: t(entry.title),
        summary: t(entry.summary),
        href: entry.href,
        highlights: [],
      };
    case "grades": {
      const term = termName(entry.term);
      return {
        ...base,
        title: t(m.gradesTitle, { term }),
        summary: t(m.gradesSummary, { term }),
        href: termPath(entry.term),
        highlights: [],
      };
    }
  }
}

/**
 * The launch entry's first `count` highlights, for the one-time beta
 * welcome; none when the changelog has no launch entry.
 */
export function launchHighlights(
  entries: readonly WhatsNewEntry[],
  count: number,
): readonly ShownHighlight[] {
  const launch = entries.find((entry) => entry.kind === "launch");
  return launch === undefined
    ? []
    : showEntry(launch).highlights.slice(0, count);
}
