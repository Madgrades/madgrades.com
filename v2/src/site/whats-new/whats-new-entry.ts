import type { MessageDescriptor } from "@lingui/core";
import type { Season } from "../../domain/terms/term.ts";

/** A product screenshot in the shots folder, captured in every locale. */
export type WhatsNewShotName = "sources" | "cite" | "phone";

/** A screenshot that shows a highlight, with its description. */
export interface WhatsNewShot {
  readonly name: WhatsNewShotName;
  readonly alt: MessageDescriptor;
}

/** One thing to try from a launch entry, with the page that shows it. */
export interface WhatsNewHighlight {
  /** The page's `#anchor` for this highlight, kept for links to it. */
  readonly id?: string;
  readonly title: MessageDescriptor;
  readonly body: MessageDescriptor;
  /** Only when it is about one page a reader would want to open. */
  readonly href?: string;
  readonly shot?: WhatsNewShot;
}

interface EntryBase {
  /** Stable and unique: the page's `#anchor` and the "seen" marker. */
  readonly id: string;
  /** The day it shipped, `YYYY-MM-DD`. */
  readonly date: string;
}

/**
 * An entry in the What's new changelog. Each kind carries only what it
 * shows: a launch lists highlights, a feature links to where it lives, news
 * tells what happened and links to its full report, and new grades name
 * their term (the copy is shared, so a new semester is one
 * line in whats-new-entries.ts).
 */
export type WhatsNewEntry =
  | (EntryBase & {
      readonly kind: "launch";
      readonly title: MessageDescriptor;
      readonly summary: MessageDescriptor;
      readonly highlights: readonly WhatsNewHighlight[];
    })
  | (EntryBase & {
      readonly kind: "feature";
      readonly title: MessageDescriptor;
      readonly summary: MessageDescriptor;
      readonly href: string;
    })
  | (EntryBase & {
      readonly kind: "news";
      readonly title: MessageDescriptor;
      /** The short version, which the page corner shows alone. */
      readonly summary: MessageDescriptor;
      /** The rest of the story, only on the What's new page. */
      readonly paragraphs: readonly MessageDescriptor[];
      readonly reportHref: string;
    })
  | (EntryBase & {
      readonly kind: "grades";
      readonly term: { readonly season: Season; readonly year: number };
    });
