import type { AstroGlobal } from "astro";
import type { FlagName } from "../../../site/flags/flag-registry.ts";
import { openLab } from "../../../site/flags/flag-settings.ts";

/**
 * The answer for a page whose flag is off: the 404 page, which names the
 * experiment and links to it while visitors can still turn it on. The same
 * for everyone without the flag.
 */
export function labOff(astro: AstroGlobal, name: FlagName): Promise<Response> {
  return astro.rewrite(
    openLab(name) === undefined ? "/404" : `/404?lab=${name}`,
  );
}
