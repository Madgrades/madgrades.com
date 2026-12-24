import { termPath } from "../../domain/terms/term-slug.ts";
import { formatDay } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import type { WhatsNewEntry, WhatsNewShotName } from "./whats-new-entry.ts";
import { whatsNewMessages as m } from "./whats-new.messages.ts";

/** A highlight with its copy in the request's language. */
export interface ShownHighlight {
  readonly id: string | undefined;
  readonly title: string;
  readonly body: string;
  readonly href: string | undefined;
  readonly shot:
    { readonly name: WhatsNewShotName; readonly alt: string } | undefined;
}

/** Where an entry leads: a page to use, or a report to read. */
export interface ShownEntryLink {
  readonly kind: "try" | "report";
  readonly href: string;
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
  readonly paragraphs: readonly string[];
  readonly link: ShownEntryLink | undefined;
  readonly highlights: readonly ShownHighlight[];
}

/** Turns an entry into the text and links a page shows. */
export function showEntry(entry: WhatsNewEntry): ShownEntry {
  const base = {
    id: entry.id,
    isoDate: entry.date,
    date: formatDay(entry.date),
  };
  switch (entry.kind) {
    case "launch":
      return {
        ...base,
        title: t(entry.title),
        summary: t(entry.summary),
        paragraphs: [],
        link: undefined,
        highlights: entry.highlights.map((highlight) => ({
          id: highlight.id,
          title: t(highlight.title),
          body: t(highlight.body),
          href: highlight.href,
          shot:
            highlight.shot === undefined
              ? undefined
              : { name: highlight.shot.name, alt: t(highlight.shot.alt) },
        })),
      };
    case "feature":
      return {
        ...base,
        title: t(entry.title),
        summary: t(entry.summary),
        paragraphs: [],
        link: { kind: "try", href: entry.href },
        highlights: [],
      };
    case "news":
      return {
        ...base,
        title: t(entry.title),
        summary: t(entry.summary),
        paragraphs: entry.paragraphs.map((paragraph) => t(paragraph)),
        link: { kind: "report", href: entry.reportHref },
        highlights: [],
      };
    case "grades": {
      const term = termName(entry.term);
      return {
        ...base,
        title: t(m.gradesTitle, { term }),
        summary: t(m.gradesSummary, { term }),
        paragraphs: [],
        link: { kind: "try", href: termPath(entry.term) },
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
