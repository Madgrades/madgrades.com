/**
 * The API's uptime for the footer badge, from UptimeRobot, as v1 showed it:
 * the last 7 days' percentage and the monitor's status. Fetched on the
 * server and kept for 15 minutes, so pages never wait on it for long and
 * browsers never call UptimeRobot.
 */
export type Uptime =
  | { readonly kind: "unknown" }
  | { readonly kind: "down" }
  | { readonly kind: "unstable" }
  | { readonly kind: "up"; readonly percent: number };

/** The badge's color, by the same thresholds as v1. */
export type UptimeTone = "grey" | "red" | "orange" | "yellow" | "green";

export function uptimeTone(uptime: Uptime): UptimeTone {
  switch (uptime.kind) {
    case "unknown":
      return "grey";
    case "down":
      return "red";
    case "unstable":
      return "orange";
    case "up":
      return uptime.percent < 75
        ? "red"
        : uptime.percent < 95
          ? "orange"
          : uptime.percent < 99
            ? "yellow"
            : "green";
  }
}

/** Reads UptimeRobot's getMonitors response; anything unexpected is unknown. */
export function uptimeFromResponse(body: unknown): Uptime {
  const monitor = (
    body as { monitors?: { status?: number; custom_uptime_ranges?: string }[] }
  ).monitors?.[0];
  if (monitor === undefined) {
    return { kind: "unknown" };
  }
  if (monitor.status === 9) {
    return { kind: "down" };
  }
  if (monitor.status === 8) {
    return { kind: "unstable" };
  }
  // v1 showed the percentage for paused and not yet checked monitors too.
  const percent = Number.parseFloat(monitor.custom_uptime_ranges ?? "");
  if (Number.isNaN(percent)) {
    return { kind: "unknown" };
  }
  return { kind: "up", percent: Math.min(100, percent) };
}

const ttlMs = 15 * 60_000;
// A failed or slow read is retried sooner, so one timeout doesn't hide the
// badge for the whole 15 minutes.
const retryMs = 60_000;
const timeoutMs = 800;
let cached: { value: Promise<Uptime>; at: number; ttl: number } | undefined;

/**
 * The current uptime of one monitor, cached; unknown without a key or when
 * it's slow. The key is account-wide, so the monitor is named explicitly.
 */
export function currentUptime(
  apiKey: string | undefined,
  monitorId: number,
  now: number,
): Promise<Uptime> {
  if (apiKey === undefined || apiKey === "") {
    return Promise.resolve({ kind: "unknown" });
  }
  if (cached !== undefined && now - cached.at < cached.ttl) {
    return cached.value;
  }
  const week = Math.floor(now / 1000);
  const body = new URLSearchParams({
    api_key: apiKey,
    format: "json",
    monitors: String(monitorId),
    custom_uptime_ranges: `${String(week - 7 * 86_400)}_${String(week)}`,
  });
  const value = fetch("https://api.uptimerobot.com/v2/getMonitors", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(timeoutMs),
  })
    .then((response) => response.json() as Promise<unknown>)
    .then(uptimeFromResponse)
    .catch((): Uptime => ({ kind: "unknown" }));
  const entry = { value, at: now, ttl: ttlMs };
  cached = entry;
  void value.then((uptime) => {
    if (uptime.kind === "unknown") {
      entry.ttl = retryMs;
    }
  });
  return value;
}
