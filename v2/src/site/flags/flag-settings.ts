import type { AstroCookies } from "astro";
import { MADGRADES_FLAG_KEY, MADGRADES_FLAGS_OFF } from "astro:env/server";
import {
  evaluateFlags,
  labsCookieName,
  parseKillSwitch,
  type FlagSettings,
  type FlagState,
} from "./flag-evaluation.ts";
import { flagRegistry } from "./flag-registry.ts";
import { ownerCookieName, usableFlagKey } from "./flag-signing.ts";

const killSwitch = parseKillSwitch(MADGRADES_FLAGS_OFF, flagRegistry);
if (killSwitch.unknown.length > 0) {
  // A typo here must not stop a restart meant to turn something off.
  console.warn(
    `MADGRADES_FLAGS_OFF names no flag: ${killSwitch.unknown.join(", ")}`,
  );
}

/** This server's flag settings, read once from its environment. */
export const flagSettings: FlagSettings = {
  registry: flagRegistry,
  key: usableFlagKey(MADGRADES_FLAG_KEY),
  killSwitch: killSwitch.killSwitch,
};

/** The flags for one request, from its cookies and user agent. */
export function flagsForRequest(
  request: Request,
  cookies: AstroCookies,
  now: Date,
): FlagState {
  return evaluateFlags(flagSettings, {
    userAgent: request.headers.get("user-agent"),
    ownerCookie: cookies.get(ownerCookieName)?.value,
    labsCookie: cookies.get(labsCookieName)?.value,
    nowSeconds: Math.floor(now.getTime() / 1000),
  });
}
