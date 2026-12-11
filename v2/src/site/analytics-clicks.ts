import { track, type AnalyticsEvent } from "../api/browser/analytics-events.ts";
import { parseLocale } from "../i18n/locale.ts";
import { languageSwitchPath } from "../ui/language-switcher/language-switch.ts";

/**
 * The event a click on `link` stands for, if any: a source PDF or CSV, a
 * data issue report, or a language choice. These are plain links, server
 * rendered without JavaScript, so one listener on the document reads them
 * instead of a script per component.
 */
export function linkEvent(link: HTMLAnchorElement): AnalyticsEvent | undefined {
  if (link.dataset.termReport !== undefined) {
    return { name: "data_issue_report", params: { report_channel: "email" } };
  }
  const channel = link.dataset.issueReport;
  if (channel === "email" || channel === "github") {
    return { name: "data_issue_report", params: { report_channel: channel } };
  }
  const url = new URL(link.href, location.href);
  if (url.origin === location.origin && url.pathname === languageSwitchPath) {
    const language = parseLocale(url.searchParams.get("to"));
    return language === undefined
      ? undefined
      : { name: "language_change", params: { chosen_language: language } };
  }
  const path = url.pathname.toLowerCase();
  if (path.endsWith(".pdf")) {
    return { name: "source_open", params: { source_type: "pdf" } };
  }
  if (path.endsWith(".csv")) {
    return { name: "source_open", params: { source_type: "csv" } };
  }
  return undefined;
}

/** Sends the event for each tracked link the visitor clicks. */
export function trackLinkClicks(): void {
  document.addEventListener("click", (event) => {
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]")
        : null;
    const tracked = link === null ? undefined : linkEvent(link);
    if (tracked !== undefined) {
      track(tracked);
    }
  });
}
