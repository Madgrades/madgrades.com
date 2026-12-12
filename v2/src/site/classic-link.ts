/** The way back to classic Madgrades from a page of the new one. */
export type ClassicLink =
  /** On madgrades.com: this page with `variant=classic`, which switches the visitor in place (site/rollout.ts). */
  | { readonly kind: "rollout"; readonly href: string }
  /** On the beta: the same page on madgrades.com, in a new tab (site/beta-preview.ts). */
  | { readonly kind: "beta"; readonly href: string };
