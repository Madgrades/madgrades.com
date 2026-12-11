interface ImportMetaEnv {
  /** The commit the site was built from, for the footer's revision badge. */
  readonly PUBLIC_GIT_REV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    /** The look the page renders in; only development can pick "clean". */
    look: import("./site/look.ts").Look;
    /** The visitor's saved timeframe preset from the `mg_range` SSR cookie. */
    timeframePreset?: import("./domain/terms/timeframe.ts").TimeframePreset;
    /** The feature flags on for this request (src/site/flags/). */
    flags: import("./site/flags/flag-evaluation.ts").FlagState;
    /** The request's API calls, for its Server-Timing header. */
    apiTiming: import("./api/server/api-timing.ts").ApiTiming;
  }
}
