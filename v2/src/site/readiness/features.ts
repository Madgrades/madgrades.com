import type { AnalyticsKind } from "../analytics.ts";

/**
 * Where the server runs, from MADGRADES_ENV. Madgrades/dockerfiles pins it
 * per environment, so no host's .env can leave it out; anything else is a
 * developer's machine or a test.
 */
export const siteEnvironments = ["dev", "beta", "production"] as const;
export type SiteEnvironment = (typeof siteEnvironments)[number];

/**
 * The settings that turn a visible feature on. Each is optional in the
 * astro:env schema, so dev and tests run without them, and a beta or
 * production server refuses to start without them (startupError), since
 * there a missing one only shows as a quietly degraded page.
 */
export interface FeatureSettings {
  readonly UPTIME_ROBOT_API_KEY: string | undefined;
  readonly ANALYTICS: AnalyticsKind;
  readonly GA4_ID: string | undefined;
  readonly ADSENSE_CLIENT: string | undefined;
  readonly ADSENSE_SEARCH_SLOT: string | undefined;
  readonly MADGRADES_FLAG_KEY: string | undefined;
}

export type FeatureName = "uptime" | "analytics" | "ads" | "flags";

export type FeatureState =
  | { readonly kind: "configured" }
  /** Turned off on purpose, such as ANALYTICS=off. */
  | { readonly kind: "off" }
  | { readonly kind: "missing"; readonly variables: readonly string[] };

function needs(
  settings: FeatureSettings,
  names: readonly (keyof FeatureSettings)[],
): FeatureState {
  const variables = names.filter((name) => {
    const value = settings[name];
    return value === undefined || value === "";
  });
  return variables.length === 0
    ? { kind: "configured" }
    : { kind: "missing", variables };
}

/** Each feature's state, by the variables it reads. */
export function featureStates(
  settings: FeatureSettings,
): Record<FeatureName, FeatureState> {
  return {
    uptime: needs(settings, ["UPTIME_ROBOT_API_KEY"]),
    analytics:
      settings.ANALYTICS === "off"
        ? { kind: "off" }
        : needs(settings, ["GA4_ID"]),
    ads: needs(settings, ["ADSENSE_CLIENT", "ADSENSE_SEARCH_SLOT"]),
    // Internal feature flags: without the key nobody can turn one on.
    flags: needs(settings, ["MADGRADES_FLAG_KEY"]),
  };
}

/** The variables `environment` requires that are not set. */
export function missingVariables(
  environment: SiteEnvironment,
  settings: FeatureSettings,
): string[] {
  if (environment === "dev") {
    return [];
  }
  return Object.values(featureStates(settings)).flatMap((state) =>
    state.kind === "missing" ? state.variables : [],
  );
}

/** Why the server must not start, naming variables only, never values. */
export function startupError(
  environment: SiteEnvironment,
  settings: FeatureSettings,
): string | undefined {
  const missing = missingVariables(environment, settings);
  return missing.length === 0
    ? undefined
    : `MADGRADES_ENV is ${environment}, which needs these variables set: ${missing.join(", ")}`;
}
