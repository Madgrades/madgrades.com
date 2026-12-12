/** The visitor's own flags that are on, and the page that lists them. */
export interface ExperimentsOn {
  readonly count: number;
  /** /flags for the owner, /labs for everyone else. */
  readonly href: string;
}
