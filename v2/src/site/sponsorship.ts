import black from "./sponsors/mechanize-black.svg?url";
import white from "./sponsors/mechanize-white.svg?url";

/** A sponsor: shown in a dismissible banner and in the footer. */
export interface Sponsor {
  readonly name: string;
  readonly url: string;
  /** Logos for light and dark backgrounds. */
  readonly logoForLight: string;
  readonly logoForDark: string;
  /** The browser storage key that remembers a dismissed banner. */
  readonly storageKey: string;
  readonly callToAction: string;
  /** One is picked per page. */
  readonly taglines: readonly string[];
}

/** Mechanize's logos, kept for when its sponsorship returns. */
export const mechanizeLogos = { forLight: black, forDark: white } as const;

/** The active sponsor, or undefined for none, as v1's config has it. */
export const sponsor: Sponsor | undefined = undefined;
