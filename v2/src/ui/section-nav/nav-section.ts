/** A link in "On this page" (section-nav.astro). */
export interface NavSection {
  /** The section's element id, without the #. */
  readonly id: string;
  readonly label: string;
}
