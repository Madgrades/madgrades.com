import type { AstroCookies } from "astro";
import { MADGRADES_FLAG_KEY, MADGRADES_FLAGS_OFF } from "astro:env/server";
import {
  evaluateFlags,
  isKilled,
  labsCookieName,
  parseKillSwitch,
  type FlagSettings,
  type FlagState,
} from "./flag-evaluation.ts";
import { flagNamed, flagRegistry, type FlagStage } from "./flag-registry.ts";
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

/**
 * A flag visitors can turn on at /labs now: in the labs stage and not
 * switched off for everyone.
 */
export function openLab(
  name: string,
): Extract<FlagStage, { kind: "labs" }> | undefined {
  const stage = flagNamed(name)?.stage;
  return stage?.kind === "labs" && !isKilled(flagSettings.killSwitch, name)
    ? stage
    : undefined;
}

/** Whether /labs has anything to try; without it the footer drops the link. */
export const labsOpen: boolean = flagSettings.registry.some(
  ({ name }) => openLab(name) !== undefined,
);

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
