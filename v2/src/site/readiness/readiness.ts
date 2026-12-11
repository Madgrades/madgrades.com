import type { Uptime } from "../uptime.ts";
import {
  featureStates,
  missingVariables,
  type FeatureName,
  type FeatureSettings,
  type SiteEnvironment,
} from "./features.ts";

/** A feature as /readyz reports it: by state only, never a value. */
export type FeatureReport = "configured" | "off" | "missing" | "degraded";

/** What /readyz answers. */
export interface Readiness {
  /** False when a deploy's smoke check should fail. */
  readonly ready: boolean;
  readonly environment: SiteEnvironment;
  readonly features: Record<FeatureName, FeatureReport>;
  /** The variables `environment` requires that are not set. */
  readonly missing: readonly string[];
}

/**
 * The site's readiness in `environment`: every feature it needs there is
 * configured, and the ones checked live work. The uptime badge is live:
 * with a key but no answer from UptimeRobot it would read Unknown, which is
 * what visitors saw in production without the key.
 */
export function readiness(
  environment: SiteEnvironment,
  settings: FeatureSettings,
  uptime: Uptime,
): Readiness {
  const states = featureStates(settings);
  const features: Record<FeatureName, FeatureReport> = {
    uptime:
      states.uptime.kind === "configured" && uptime.kind === "unknown"
        ? "degraded"
        : states.uptime.kind,
    analytics: states.analytics.kind,
    ads: states.ads.kind,
    flags: states.flags.kind,
  };
  const missing = missingVariables(environment, settings);
  return {
    ready:
      missing.length === 0 && !Object.values(features).includes("degraded"),
    environment,
    features,
    missing,
  };
}
