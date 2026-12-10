import type { Timeframe } from "../../domain/terms/timeframe.ts";
import { t } from "../../i18n/i18n.ts";
import { timeframeToggleMessages as tm } from "../timeframe-toggle/timeframe-toggle.messages.ts";
import { timeframePopoverMessages as pm } from "./timeframe-popover.messages.ts";

/** Full GPA scope label, such as "All-time Avg GPA" or "Last 5 yrs Avg GPA". */
export function timeframeGpaLabel(timeframe: Timeframe): string {
  if (timeframe.kind === "custom") {
    return t(pm.customGpa);
  }
  if (timeframe.preset === "5y") {
    return t(pm.last5YearsGpa);
  }
  if (timeframe.preset === "10y") {
    return t(pm.last10YearsGpa);
  }
  return t(pm.allTimeGpa);
}

/** Short scope label, such as "All time", "Last 5 yrs", "Last 10 yrs", or "Custom range". */
export function timeframeShortLabel(timeframe: Timeframe): string {
  if (timeframe.kind === "custom") {
    return t(pm.customRangeLabel);
  }
  if (timeframe.preset === "5y") {
    return t(tm.fiveYears);
  }
  if (timeframe.preset === "10y") {
    return t(tm.tenYears);
  }
  return t(tm.all);
}
