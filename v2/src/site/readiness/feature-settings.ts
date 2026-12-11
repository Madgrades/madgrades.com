import {
  ADSENSE_CLIENT,
  ADSENSE_SEARCH_SLOT,
  ANALYTICS,
  GA4_ID,
  MADGRADES_ENV,
  MADGRADES_FLAG_KEY,
  UPTIME_ROBOT_API_KEY,
} from "astro:env/server";
import { startupError, type FeatureSettings } from "./features.ts";

/** This server's feature settings, from its environment. */
export const featureSettings: FeatureSettings = {
  UPTIME_ROBOT_API_KEY,
  ANALYTICS,
  GA4_ID,
  ADSENSE_CLIENT,
  ADSENSE_SEARCH_SLOT,
  MADGRADES_FLAG_KEY,
};

/**
 * Throws when MADGRADES_ENV needs a feature setting that is not set. The
 * middleware calls it as it loads, which the built server does before it
 * listens (integrations/preload-pages.ts), so a beta or production server
 * missing one exits non-zero, its container never turns healthy, and the
 * deploy keeps the old one.
 */
export function checkFeatureSettings(): void {
  const error = startupError(MADGRADES_ENV, featureSettings);
  if (error !== undefined) {
    throw new Error(error);
  }
}
