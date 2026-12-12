/**
 * Keeps the course filters describing exactly the data shown. A change
 * loads a new server-rendered page; until it arrives the charts are marked
 * busy, and when it can't arrive (offline, or the load failed and the
 * visitor came back) the pickers go back to what the page was rendered for.
 *
 * The forms are `form[data-auto-submit]`, the charts they drive
 * `[data-filter-results]`, and each form's `[data-offline-message]` is a
 * status line holding the translated text in that attribute.
 */

import {
  track,
  type CourseFilter,
} from "../../../api/browser/analytics-events.ts";
import { overlayEntryOnTop } from "../../../ui/primitives/overlay/overlay-history.ts";

const scrollStorageKey = "mg_filter_scroll";
const scrollMaxAgeMs = 15_000;

interface SavedFilterScroll {
  readonly path: string;
  readonly y: number;
  readonly at: number;
}

function saveFilterScroll(): void {
  try {
    const payload: SavedFilterScroll = {
      path: window.location.pathname,
      y: window.scrollY,
      at: Date.now(),
    };
    sessionStorage.setItem(scrollStorageKey, JSON.stringify(payload));
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
}

function restoreFilterScroll(): void {
  try {
    const raw = sessionStorage.getItem(scrollStorageKey);
    if (raw === null) {
      return;
    }
    sessionStorage.removeItem(scrollStorageKey);
    const parsed = JSON.parse(raw) as Partial<SavedFilterScroll>;
    if (
      typeof parsed.path !== "string" ||
      typeof parsed.y !== "number" ||
      typeof parsed.at !== "number"
    ) {
      return;
    }
    if (
      parsed.path === window.location.pathname &&
      Date.now() - parsed.at < scrollMaxAgeMs &&
      parsed.y > 0
    ) {
      window.scrollTo({ top: parsed.y, behavior: "instant" });
    }
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
}

/**
 * Which instructor and term pickers a submission changes from the page's
 * own URL, by field name (a comparison prefixes them, as `firstTermCode`).
 * An absent field is the "all" choice, the empty value.
 */
export function changedCourseFilters(
  current: URLSearchParams,
  submitted: Iterable<readonly [string, FormDataEntryValue]>,
): readonly CourseFilter[] {
  const changed: CourseFilter[] = [];
  for (const [key, value] of submitted) {
    const filter: CourseFilter | undefined = /instructorId$/i.test(key)
      ? "instructor"
      : /termCode$/i.test(key)
        ? "term"
        : undefined;
    if (filter !== undefined && value !== (current.get(key) ?? "")) {
      changed.push(filter);
    }
  }
  return changed;
}

/** What a change can do now: load the new page, or not (offline). */
export type ChangeOutcome = { kind: "load" } | { kind: "offline" };

/** Whether a change can load, given the browser's own idea of the network. */
export function changeOutcome(online: boolean): ChangeOutcome {
  return online ? { kind: "load" } : { kind: "offline" };
}

function filterForms(): readonly HTMLFormElement[] {
  return [
    ...document.querySelectorAll<HTMLFormElement>("form[data-auto-submit]"),
  ];
}

function results(): NodeListOf<HTMLElement> {
  return document.querySelectorAll<HTMLElement>("[data-filter-results]");
}

function setBusy(busy: boolean): void {
  for (const element of results()) {
    if (busy) {
      element.setAttribute("aria-busy", "true");
    } else {
      element.removeAttribute("aria-busy");
    }
  }
}

function isBusy(): boolean {
  return [...results()].some((e) => e.getAttribute("aria-busy") === "true");
}

/** Writes or clears the form's status line; a screen reader reads it out. */
function setMessage(form: HTMLFormElement, shown: boolean): void {
  const status = form.querySelector<HTMLElement>("[data-offline-message]");
  if (status !== null) {
    status.textContent = shown ? (status.dataset.offlineMessage ?? "") : "";
  }
}

/**
 * Puts every picker back to the rendered choice and drops the busy mark.
 * The native selects reset to their `selected` options and the pickers
 * (OptionSelect) listen for the reset.
 */
function revert(forms: readonly HTMLFormElement[], offline: boolean): void {
  setBusy(false);
  for (const form of forms) {
    // Empty choices were disabled to keep them out of the URL.
    for (const select of form.querySelectorAll("select")) {
      select.disabled = false;
    }
    form.reset();
    setMessage(form, offline);
  }
}

function load(form: HTMLFormElement, event: Event | undefined): void {
  if (changeOutcome(navigator.onLine).kind === "offline") {
    event?.preventDefault();
    revert([form], true);
    return;
  }
  for (const filter of changedCourseFilters(
    new URLSearchParams(location.search),
    new FormData(form),
  )) {
    track({ name: "course_filter_change", params: { filter_name: filter } });
  }
  setMessage(form, false);
  setBusy(true);
  if (form.hasAttribute("data-preserve-scroll")) {
    saveFilterScroll();
  }
  if (event === undefined) {
    // Empty choices stay out of the URL, as v1's links had them.
    for (const select of form.querySelectorAll("select")) {
      select.disabled = select.value === "";
    }
  }
  if (overlayEntryOnTop()) {
    // Chosen in an open filter sheet: the new page takes the sheet's
    // history entry, so Back goes to the page before, not to the sheet.
    event?.preventDefault();
    location.replace(submissionUrl(form));
  } else if (event === undefined) {
    form.submit();
  }
}

/** The URL a GET submission of `form` loads. */
function submissionUrl(form: HTMLFormElement): string {
  const url = new URL(form.action);
  const fields = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === "string") {
      fields.append(key, value);
    }
  }
  url.search = fields.toString();
  return url.href;
}

/** Wires up the filter forms on this page. */
export function watchFilterForms(): void {
  const doc = document as Document & { readonly prerendering?: boolean };
  if (doc.prerendering === true) {
    document.addEventListener("prerenderingchange", restoreFilterScroll, {
      once: true,
    });
  } else {
    restoreFilterScroll();
  }

  for (const form of filterForms()) {
    // A native select changed (before the picker hydrates, or without it).
    form.addEventListener("change", (event) => {
      if (event.target instanceof HTMLSelectElement) {
        load(form, undefined);
      }
    });
    // A picker chose (it calls requestSubmit).
    form.addEventListener("submit", (event) => {
      load(form, event);
    });
  }
  // The connection dropped while the new page loads: stop waiting for it.
  addEventListener("offline", () => {
    if (isBusy()) {
      window.stop();
      revert(filterForms(), true);
    }
  });
  // Shown again, from the back-forward cache or after a failed load and
  // Back: whatever the pickers said when the page was left, it shows the
  // data it was rendered for.
  addEventListener("pageshow", () => {
    revert(filterForms(), !navigator.onLine && isBusy());
  });
}
