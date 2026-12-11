import type { APIRoute } from "astro";
import { MADGRADES_ENV, UPTIME_ROBOT_MONITOR_ID } from "astro:env/server";
import { currentUptime } from "../uptime.ts";
import { featureSettings } from "./feature-settings.ts";
import { readiness } from "./readiness.ts";

/**
 * GET /readyz: each feature as configured, off, missing or degraded, by
 * name only, 200 when the site is ready for visitors in its environment and
 * 503 when not. Deploys read it after a beta or production rollout
 * (Madgrades/dockerfiles); /healthz stays the container's healthcheck.
 */
export const GET: APIRoute = async () => {
  const uptime = await currentUptime(
    featureSettings.UPTIME_ROBOT_API_KEY,
    UPTIME_ROBOT_MONITOR_ID,
    Date.now(),
  );
  const report = readiness(MADGRADES_ENV, featureSettings, uptime);
  return new Response(`${JSON.stringify(report, null, 2)}\n`, {
    status: report.ready ? 200 : 503,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
};
