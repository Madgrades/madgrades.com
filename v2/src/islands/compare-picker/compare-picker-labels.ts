import { t } from "../../i18n/i18n.ts";
import type { ComparePickerLabels } from "./compare-picker.tsx";
import { comparePickerMessages as pm } from "./compare-picker.messages.ts";

/**
 * The picker's text in the page's language, rendered on the server and
 * handed to the island, which has no message catalog of its own.
 */
export function comparePickerLabels(): ComparePickerLabels {
  return {
    searchLabel: t(pm.searchLabel),
    searchPlaceholder: t(pm.searchPlaceholder),
    hint: t(pm.hint),
    noResults: t(pm.noResults),
    unavailable: t(pm.unavailable),
    current: t(pm.current),
    browseAll: t(pm.browseAll),
    gradeDistribution: t(pm.gradeDistribution, { shares: "{shares}" }),
  };
}
