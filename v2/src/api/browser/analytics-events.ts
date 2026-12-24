import type { Locale } from "../../i18n/locale.ts";

declare global {
  interface Window {
    /**
     * Defined by the page layout's analytics script when analytics is on:
     * sends a GA4 event through gtag, queued until gtag.js has loaded, and
     * carried to the next page if this one is left before then. Undefined
     * when analytics is off.
     */
    analyticsEvent?: (name: string, params: object) => void;
  }
}

/** Where a search box sits: the home page's hero or the site header. */
export type SearchBoxPlace = "hero" | "header";

/** What kind of page a search suggestion opens. */
export type SuggestionKind =
  "course" | "subject" | "instructor" | "designation" | "major";

/** Which course page filter changed. */
export type CourseFilter = "instructor" | "term" | "timeframe" | "term_range";

/**
 * Every GA4 event the site sends for a visitor's action, besides the page
 * view and web vitals. Names are snake_case; parameters are a few short
 * enums and never anything typed by or about the visitor. A parameter shows
 * in GA reports only once it is registered as a custom dimension
 * (docs/ANALYTICS.md lists them). `ad_slot_view` (`ad_placement`: sidebar,
 * inline or instructors) is sent by the ad slot's inline script (ui/ad-slot), which
 * cannot import this module.
 */
export type AnalyticsEvent =
  | {
      readonly name: "search_submit";
      readonly params: {
        readonly search_box: SearchBoxPlace;
        /** The results page, or Enter going straight to a sure match. */
        readonly search_target: "results" | "top_match";
      };
    }
  | {
      readonly name: "suggestion_choose";
      readonly params: {
        readonly search_box: SearchBoxPlace;
        readonly suggestion_kind: SuggestionKind;
      };
    }
  | {
      readonly name: "course_filter_change";
      readonly params: { readonly filter_name: CourseFilter };
    }
  | {
      readonly name: "compare_open";
      readonly params: {
        readonly compare_mode: "add" | "replace-first" | "replace-second";
      };
    }
  | { readonly name: "shortlist_add" | "shortlist_remove" }
  | { readonly name: "share_open" }
  | {
      readonly name: "citation_copy";
      readonly params: { readonly citation_format: "apa" | "bibtex" };
    }
  | {
      readonly name: "source_open";
      readonly params: { readonly source_type: "pdf" | "csv" };
    }
  | {
      readonly name: "data_issue_report";
      readonly params: { readonly report_channel: "email" | "github" };
    }
  | {
      readonly name: "language_change";
      readonly params: { readonly chosen_language: Locale };
    }
  | {
      readonly name: "theme_change";
      readonly params: { readonly chosen_theme: "system" | "light" | "dark" };
    };

/** Sends one event to GA4; does nothing when analytics is off. */
export function track(event: AnalyticsEvent): void {
  window.analyticsEvent?.(event.name, "params" in event ? event.params : {});
}
