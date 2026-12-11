import type { MessageDescriptor } from "@lingui/core";
import type { Season } from "../../domain/terms/term.ts";

/** One thing to try from a launch entry, with the page that shows it. */
export interface WhatsNewHighlight {
  readonly title: MessageDescriptor;
  readonly body: MessageDescriptor;
  /** Where to try it; absent for site-wide settings such as the theme. */
  readonly href?: string;
}

interface EntryBase {
  /** Stable and unique: the page's `#anchor` and the "seen" marker. */
  readonly id: string;
  /** The day it shipped, `YYYY-MM-DD`. */
  readonly date: string;
}

/**
 * An entry in the What's new changelog. Each kind carries only what it
 * shows: a launch lists highlights, a feature links to where it lives, and
 * new grades name their term (the copy is shared, so a new semester is one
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
      readonly kind: "grades";
      readonly term: { readonly season: Season; readonly year: number };
    });
