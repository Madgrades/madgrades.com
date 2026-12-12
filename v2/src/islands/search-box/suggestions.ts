import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import type { DesignationList } from "../../domain/course/course-tags.ts";
import type { SuggestionKind } from "../../api/browser/analytics-events.ts";
import type { TimeframePreset } from "../../domain/terms/timeframe.ts";

/** The search box's suggestions for what was typed. */
export type Suggestions =
  | { readonly kind: "closed" }
  | { readonly kind: "loading"; readonly query: string }
  | {
      readonly kind: "ready";
      readonly query: string;
      readonly courses: readonly CourseSuggestion[];
      readonly subjects: readonly Subject[];
      readonly instructors: readonly Instructor[];
      readonly designations: readonly DesignationList[];
    }
  | { readonly kind: "failed"; readonly query: string };

/**
 * What kind of page the option at `index` opens, in the order the list draws
 * them: courses, then subjects from `subjectStart`, instructors from
 * `instructorStart` and catalog designation lists from `designationStart`.
 */
export function suggestionKindAt(
  index: number,
  subjectStart: number,
  instructorStart: number,
  designationStart: number,
): SuggestionKind {
  return index < subjectStart
    ? "course"
    : index < instructorStart
      ? "subject"
      : index < designationStart
        ? "instructor"
        : "designation";
}

/** How many subjects and instructors the box suggests beside courses. */
export const entitySuggestionCount = 3;

/**
 * With subjects or instructors to show too, fewer courses, so every group
 * fits the list without scrolling far.
 */
export function courseSuggestionCount(others: number, courses: number): number {
  return others > 0 ? Math.min(courses, 5) : courses;
}

/** The course's subjects and number, such as "COMP SCI 577". */
export function courseCode(
  course: Pick<CourseSuggestion, "codes" | "subjectCodes" | "number">,
  abbreviations: Readonly<Record<string, string>>,
): string {
  if (course.codes !== undefined && course.codes.length > 0) {
    return course.codes.join(", ");
  }
  const subjects = course.subjectCodes.map(
    (code) => abbreviations[code] ?? code,
  );
  return subjects.map((s) => `${s} ${course.number}`).join(", ");
}

/** One quick suggestion chip shown under the home hero search box. */
export type TryChip =
  | { readonly kind: "query"; readonly label: string }
  | { readonly kind: "link"; readonly label: string; readonly href: string };

/** Quick course suggestions shown when tapping the mobile hero search box. */
export const quickPickQueries = [
  "COMP SCI 300",
  "PSYCH 202",
  "CHEM 103",
  "MATH 340",
] as const;

/** Compact number formatting for dense browser UI labels, such as `11.1K`. */
const compactNumber = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumSignificantDigits: 3,
});

export function formatCompact(value: number): string {
  return value < 1000
    ? Math.round(value).toLocaleString("en")
    : compactNumber.format(value);
}

/** Substitutes a formatted count into a server-translated template string. */
export function fillCount(template: string, count: string): string {
  return template.replace("{count}", count);
}

/** Cached suggestion bundle so repeated or edited queries feel instant. */
export interface CachedSuggestions {
  readonly courses: readonly CourseSuggestion[];
  readonly subjects: readonly Subject[];
  readonly instructors: readonly Instructor[];
  readonly designations: readonly DesignationList[];
}

const maxSuggestionCache = 50;
const suggestionCache = new Map<string, CachedSuggestions>();

function cacheKey(
  query: string,
  compareWith: string | undefined,
  timeframe: TimeframePreset = "all",
): string {
  return `${timeframe}\0${compareWith ?? ""}\0${query.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

/** Returns cached suggestions (and refreshes LRU order), if present. */
export function getCachedSuggestions(
  query: string,
  compareWith: string | undefined,
  timeframe?: TimeframePreset,
): CachedSuggestions | undefined {
  const key = cacheKey(query, compareWith, timeframe);
  const hit = suggestionCache.get(key);
  if (hit !== undefined) {
    suggestionCache.delete(key);
    suggestionCache.set(key, hit);
  }
  return hit;
}

/** Stores a completed suggestion lookup in the bounded in-memory cache. */
export function setCachedSuggestions(
  query: string,
  compareWith: string | undefined,
  entry: CachedSuggestions,
  timeframe?: TimeframePreset,
): void {
  const key = cacheKey(query, compareWith, timeframe);
  if (suggestionCache.has(key)) {
    suggestionCache.delete(key);
  } else if (suggestionCache.size >= maxSuggestionCache) {
    const oldest = suggestionCache.keys().next().value;
    if (oldest !== undefined) {
      suggestionCache.delete(oldest);
    }
  }
  suggestionCache.set(key, entry);
}

/** Clears the client-side suggestion cache (for isolated unit tests). */
export function clearSuggestionCache(): void {
  suggestionCache.clear();
}

function normalizeMatchText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function candidateCodesOf(
  course: CourseSuggestion,
  abbreviations: Readonly<Record<string, string>>,
): readonly string[] {
  return course.codes !== undefined && course.codes.length > 0
    ? course.codes
    : course.subjectCodes.map(
        (s) => `${abbreviations[s] ?? s} ${course.number}`,
      );
}

/**
 * Multi-word subject initials plus course number, e.g. "COMP SCI 302" -> "cs302"
 * and "CNSR SCI 657" -> "cs657". Returns undefined for single-word subjects so
 * one-letter prefixes like "m340" never auto-jump.
 */
function initialsCodeOf(code: string): string | undefined {
  const words = normalizeMatchText(code).split(/\s+/).filter(Boolean);
  if (words.length < 3) {
    return undefined;
  }
  const number = words[words.length - 1];
  if (number === undefined || !/^\d/.test(number)) {
    return undefined;
  }
  const initials = words
    .slice(0, -1)
    .map((word) => word[0] ?? "")
    .join("");
  return initials.length >= 2 ? `${initials}${number}` : undefined;
}

/**
 * Whether the top course is an unambiguous, high-confidence match for `query`
 * (sole course hit with no entity groups, exact course code, exact title, or
 * unambiguous multi-word subject initials + number such as "cs302" or "cs657").
 */
export function isHighConfidenceMatch(
  query: string,
  courses: readonly CourseSuggestion[],
  subjects: readonly Subject[],
  instructors: readonly Instructor[],
  abbreviations: Readonly<Record<string, string>>,
): boolean {
  const top = courses[0];
  if (top?.grades?.kind !== "graded") {
    return false;
  }
  // The API says which courses a subject and number, such as "bio 130",
  // name; it's sure when they name one.
  const exact = courses.filter((course) => course.exactMatch === true);
  if (exact.length > 0) {
    return exact.length === 1 && top.exactMatch === true;
  }
  if (
    courses.length === 1 &&
    subjects.length === 0 &&
    instructors.length === 0
  ) {
    return true;
  }
  const q = normalizeMatchText(query);
  if (q === "") {
    return false;
  }
  if (normalizeMatchText(top.title) === q) {
    return true;
  }
  const qNoSpace = q.replace(/\s+/g, "");
  const topCodes = candidateCodesOf(top, abbreviations);
  if (
    topCodes.some(
      (code) => normalizeMatchText(code).replace(/\s+/g, "") === qNoSpace,
    )
  ) {
    return true;
  }
  if (topCodes.some((code) => initialsCodeOf(code) === qNoSpace)) {
    const ambiguous = courses
      .slice(1)
      .some((other) =>
        candidateCodesOf(other, abbreviations).some(
          (code) => initialsCodeOf(code) === qNoSpace,
        ),
      );
    return !ambiguous;
  }
  return false;
}

/** Whether the browser viewport is currently at phone width. */
export function isPhoneViewport(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 767px)").matches
  );
}

/** Whether the primary input is a coarse touch pointer (phones, tablets). */
export function isCoarsePointer(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/** Whether the search form currently sits inside an open mobile dialog. */
export function isInOpenDialog(form: HTMLFormElement | null): boolean {
  return form?.closest("dialog[open]") !== null && form !== null;
}

/**
 * Keeps mobile search overlays inside the visual viewport above any keyboard:
 * its height and its top (a keyboard can pan the visual viewport down the
 * page), and the bottom of the header the header box's suggestions hang
 * from, which moves while the beta bar above it scrolls away. All three are
 * read again on every resize and scroll, never kept from the first open.
 */
export function bindMobileSearchViewport(
  form: HTMLFormElement,
  options: {
    readonly lockScroll: boolean;
    readonly onOutsidePointer?: (() => void) | undefined;
  },
): () => void {
  const heightVar = "--search-vv-height";
  const topVar = "--search-vv-top";
  const headerVar = "--search-header-bottom";
  const vars = [heightVar, topVar, headerVar];
  const lockClass = "search-focus-lock";
  const header = form.closest("header");
  const mq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 767px)")
      : undefined;
  const apply = () => {
    const root = document.documentElement;
    if (mq !== undefined && !mq.matches) {
      for (const name of vars) {
        root.style.removeProperty(name);
      }
      root.classList.remove(lockClass);
      return;
    }
    if (options.lockScroll) {
      root.classList.add(lockClass);
    }
    const vv = window.visualViewport;
    const px = (n: number) => `${String(Math.round(n))}px`;
    root.style.setProperty(heightVar, px(vv?.height ?? window.innerHeight));
    root.style.setProperty(topVar, px(vv?.offsetTop ?? 0));
    if (header !== null) {
      root.style.setProperty(
        headerVar,
        px(Math.max(0, header.getBoundingClientRect().bottom)),
      );
    }
  };
  const onPointerDown = (event: PointerEvent) => {
    if (
      options.onOutsidePointer !== undefined &&
      event.target instanceof Node &&
      !form.contains(event.target)
    ) {
      options.onOutsidePointer();
    }
  };
  apply();
  window.visualViewport?.addEventListener("resize", apply);
  window.visualViewport?.addEventListener("scroll", apply);
  window.addEventListener("scroll", apply, { passive: true });
  mq?.addEventListener("change", apply);
  if (options.onOutsidePointer !== undefined) {
    document.addEventListener("pointerdown", onPointerDown);
  }
  return () => {
    window.visualViewport?.removeEventListener("resize", apply);
    window.visualViewport?.removeEventListener("scroll", apply);
    window.removeEventListener("scroll", apply);
    mq?.removeEventListener("change", apply);
    if (options.onOutsidePointer !== undefined) {
      document.removeEventListener("pointerdown", onPointerDown);
    }
    for (const name of vars) {
      document.documentElement.style.removeProperty(name);
    }
    document.documentElement.classList.remove(lockClass);
  };
}

/** The elements Tab stops on inside a container, in order, if drawn. */
function tabStops(container: HTMLElement): HTMLElement[] {
  return [
    ...container.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, [tabindex]",
    ),
  ].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(":disabled, [type='hidden']") &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== "hidden",
  );
}

/**
 * Keeps Tab and Shift+Tab inside a full-screen search (the header's search
 * sheet or the home box's focus mode) while `active` says it covers the
 * page, wrapping from the last stop to the first and back. A native modal
 * dialog would let focus leave for the browser's own controls.
 */
export function wrapTabFocus(
  container: HTMLElement,
  active: () => boolean,
): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || event.defaultPrevented || !active()) {
      return;
    }
    const stops = tabStops(container);
    const first = stops[0];
    const last = stops.at(-1);
    if (first === undefined || last === undefined) {
      return;
    }
    const at = document.activeElement;
    if (event.shiftKey && (at === first || !container.contains(at))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (at === last || !container.contains(at))) {
      event.preventDefault();
      first.focus();
    }
  };
  container.addEventListener("keydown", onKeyDown);
  return () => {
    container.removeEventListener("keydown", onKeyDown);
  };
}

/** Wraps Tab inside the dialog around the form while it is open as a modal. */
export function wrapTabInSheet(
  form: HTMLFormElement,
): (() => void) | undefined {
  const sheet = form.closest("dialog");
  return sheet === null
    ? undefined
    : wrapTabFocus(sheet, () => sheet.matches(":modal"));
}

/** The option a key press moves to, wrapping around; -1 is the input. */
export function moveActive(
  active: number,
  count: number,
  key: "ArrowDown" | "ArrowUp",
): number {
  if (count === 0) {
    return -1;
  }
  if (key === "ArrowDown") {
    return active + 1 >= count ? -1 : active + 1;
  }
  return active <= -1 ? count - 1 : active - 1;
}
