import type { TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import { track } from "../../api/browser/analytics-events.ts";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import {
  gpaGrades,
  sharesOf,
  type Grades,
} from "../../domain/grades/grades.ts";
import { formatWholePercent } from "../../i18n/format.ts";
import {
  buildPickerDestinationUrl,
  comparePickerTriggerSelector,
  defaultCompareMode,
  parseCompareMode,
  type ComparePickerMode,
  type CompareTargetCourse,
  type CourseSelectionParams,
} from "./compare-url.ts";
import {
  openOverlay,
  overlayEntryOnTop,
  requestOverlayClose,
} from "../../ui/primitives/overlay/overlay-history.ts";
import pickerCss from "./compare-picker.css?inline";

export interface ComparePickerLabels {
  readonly searchLabel: string;
  readonly searchPlaceholder: string;
  readonly hint: string;
  readonly noResults: string;
  readonly unavailable: string;
  readonly current: string;
  readonly browseAll: string;
  readonly gradeDistribution: string;
}

export interface ComparePickerProps {
  readonly firstCourse: CompareTargetCourse;
  readonly secondCode?: string | undefined;
  readonly firstSelection?: CourseSelectionParams | undefined;
  readonly secondSelection?: CourseSelectionParams | undefined;
  readonly excludeCodes: readonly string[];
  readonly defaultHeading: string;
  readonly defaultFallbackHref: string;
  readonly labels: ComparePickerLabels;
  readonly client?: BrowserApi | undefined;
  readonly onNavigate?: ((url: string) => void) | undefined;
}

type SearchState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly courses: readonly CourseSuggestion[] }
  | { readonly kind: "failed" };

const debounceMs = 80;
const pickerLimit = 8;

function courseCodeLabel(course: CourseSuggestion): string {
  if (course.codes !== undefined && course.codes.length > 0) {
    return course.codes.join(", ");
  }
  return course.number;
}

function MiniGradeSpark({
  grades,
  label,
}: {
  readonly grades: Grades | undefined;
  readonly label: string;
}) {
  if (grades?.kind !== "graded") {
    return null;
  }
  const peak = Math.max(...gpaGrades.map((grade) => grades.counts[grade]));
  if (peak === 0) {
    return null;
  }
  const width = 56;
  const height = 24;
  const slot = width / gpaGrades.length;
  const bar = 5.5;
  return (
    <svg
      className="compare-picker-spark"
      width={width}
      height={height}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      role="img"
      aria-label={label.replace(
        "{shares}",
        // Joined with commas rather than Intl.ListFormat: islands format in
        // English, and "and" would read oddly inside a translated label.
        sharesOf(grades.counts)
          .map((s) => `${s.grade} ${formatWholePercent(s.share)}`)
          .join(", "),
      )}
    >
      <line
        className="base"
        x1="0"
        x2={width}
        y1={height - 0.5}
        y2={height - 0.5}
      />
      {gpaGrades.map((grade, index) => {
        const count = grades.counts[grade];
        const h =
          count === 0 ? 0 : Math.max(1.5, (count / peak) * (height - 2));
        return (
          <rect
            key={grade}
            x={index * slot + (slot - bar) / 2}
            y={height - 1 - h}
            width={bar}
            height={h}
            rx="1"
          />
        );
      })}
    </svg>
  );
}

function ensurePickerStyles(): void {
  // eslint-disable-next-line lingui/no-unlocalized-strings
  if (document.querySelector("style[data-compare-picker-styles]") !== null) {
    return;
  }
  // eslint-disable-next-line lingui/no-unlocalized-strings
  const style = document.createElement("style");
  style.dataset.comparePickerStyles = "";
  style.textContent = pickerCss;
  document.head.append(style);
}

/**
 * Instant, keyboard-accessible course search picker for starting or updating a
 * side-by-side comparison. Drawn inside the overlay shell (an OverlaySheet,
 * `dialog#compare-picker`), which owns the sheet, its header, Back and
 * Escape; this enhances any `[data-compare-picker]` trigger link on the
 * page to open it. Until then a trigger is a plain link to search.
 */
export function ComparePicker({
  firstCourse,
  secondCode,
  firstSelection,
  secondSelection,
  excludeCodes,
  defaultHeading,
  defaultFallbackHref,
  labels,
  client,
  onNavigate,
}: ComparePickerProps) {
  const id = useId();
  const [mode, setMode] = useState<ComparePickerMode>(defaultCompareMode);
  const [fallbackHref, setFallbackHref] = useState(defaultFallbackHref);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [active, setActive] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(client);

  // The sheet is closed until a click, so the picker's styles stay out of every
  // course page's inline CSS (the 20 KB budget) and arrive with the island.
  useEffect(() => {
    ensurePickerStyles();
  }, []);

  useEffect(() => {
    clientRef.current = client;
  }, [client]);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
    };
  }, []);

  /** The shell's dialog this picker is drawn in. */
  function shell(): HTMLDialogElement | null {
    // eslint-disable-next-line lingui/no-unlocalized-strings
    return rootRef.current?.closest("dialog") ?? null;
  }

  useEffect(() => {
    const dialog = shell();
    function openPicker(options: {
      readonly nextMode: ComparePickerMode;
      readonly nextHeading: string;
      readonly nextFallbackHref: string;
    }) {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
      setMode(options.nextMode);
      setFallbackHref(options.nextFallbackHref);
      setQuery("");
      setState({ kind: "idle" });
      setActive(-1);
      track({
        name: "compare_open",
        params: { compare_mode: options.nextMode },
      });
      if (dialog !== null) {
        openOverlay(dialog, { title: options.nextHeading });
      }
      // In the tap's own task, so iOS raises the keyboard.
      inputRef.current?.focus();
    }

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const trigger = target.closest<HTMLElement>(comparePickerTriggerSelector);
      // Without its sheet the trigger stays a link to search.
      if (trigger === null || dialog === null) {
        return;
      }
      event.preventDefault();
      const nextMode = parseCompareMode(trigger.dataset.compareMode);
      const nextHeading = trigger.dataset.compareHeading ?? defaultHeading;
      const nextFallbackHref =
        trigger instanceof HTMLAnchorElement
          ? `${trigger.pathname}${trigger.search}`
          : defaultFallbackHref;
      openPicker({ nextMode, nextHeading, nextFallbackHref });
    };
    // The shell closes the sheet (Back, Escape, the backdrop or its close
    // button); a search still running is dropped with it.
    const onClose = () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
      setActive(-1);
    };
    document.addEventListener("click", onDocumentClick);
    dialog?.addEventListener("close", onClose);
    // Until this runs, a trigger is a plain link to the search page. Tests
    // wait on this mark before clicking, not on hydration, which comes
    // before effects.
    if (dialog !== null) {
      dialog.dataset.ready = "";
    }
    return () => {
      if (dialog !== null) {
        delete dialog.dataset.ready;
      }
      document.removeEventListener("click", onDocumentClick);
      dialog?.removeEventListener("close", onClose);
    };
  }, [defaultHeading, defaultFallbackHref]);

  const courses = state.kind === "ready" ? state.courses : [];
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-opt-${String(index)}`;

  function runSearch(text: string) {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    const trimmed = text.trim();
    if (trimmed === "") {
      setState({ kind: "idle" });
      setActive(-1);
      return;
    }
    setState({ kind: "loading" });
    timerRef.current = setTimeout(() => {
      const controller = new AbortController();
      requestRef.current = controller;
      clientRef.current ??= createBrowserApi();
      void clientRef.current
        .suggest(trimmed, controller.signal, pickerLimit)
        .then(
          (result) => {
            if (controller.signal.aborted) {
              return;
            }
            setState({ kind: "ready", courses: result.courses });
            setActive(result.courses.length > 0 ? 0 : -1);
          },
          () => {
            if (!controller.signal.aborted) {
              setState({ kind: "failed" });
              setActive(-1);
            }
          },
        );
    }, debounceMs);
  }

  function pick(course: CourseSuggestion) {
    if (excludeCodes.includes(course.code)) {
      return;
    }
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    const destination = buildPickerDestinationUrl({
      mode,
      picked: { code: course.code, title: course.title },
      firstCourse,
      secondCode,
      firstSelection,
      secondSelection,
    });
    if (onNavigate !== undefined) {
      onNavigate(destination);
      shell()?.close();
      return;
    }
    // A choice takes the sheet's history entry, so Back skips the sheet.
    if (overlayEntryOnTop()) {
      window.location.replace(destination);
    } else {
      window.location.assign(destination);
    }
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && courses.length > 0) {
      event.preventDefault();
      setActive((current) => (current + 1 >= courses.length ? 0 : current + 1));
    } else if (event.key === "ArrowUp" && courses.length > 0) {
      event.preventDefault();
      setActive((current) => (current <= 0 ? courses.length - 1 : current - 1));
    } else if (event.key === "Escape") {
      event.preventDefault();
      const dialog = shell();
      if (dialog !== null) {
        requestOverlayClose(dialog);
      }
    } else if (event.key === "Enter" && courses.length > 0) {
      event.preventDefault();
      const chosen =
        active >= 0
          ? courses[active]
          : courses.find((course) => !excludeCodes.includes(course.code));
      if (chosen !== undefined && !excludeCodes.includes(chosen.code)) {
        pick(chosen);
      }
    }
  }

  return (
    <div className="compare-picker" ref={rootRef}>
      <div className="compare-picker-search">
        <label className="visually-hidden" htmlFor={`${id}-input`}>
          {labels.searchLabel}
        </label>
        <div className="compare-picker-field">
          <svg
            className="compare-picker-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            id={`${id}-input`}
            // type=search, so Chrome on Android offers no saved passwords,
            // addresses or cards here (#684). Preact types a search combobox
            // as having a list; it has none.
            type="search"
            list={undefined}
            className="compare-picker-input"
            value={query}
            placeholder={labels.searchPlaceholder}
            autoComplete="off"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={courses.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            onInput={(event) => {
              const value = event.currentTarget.value;
              setQuery(value);
              runSearch(value);
            }}
            onKeyDown={onKeyDown}
          />
          {state.kind === "loading" && (
            <span
              className="spinner compare-picker-spinner"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="compare-picker-body" aria-busy={state.kind === "loading"}>
        {state.kind === "idle" && (
          <p className="compare-picker-message">{labels.hint}</p>
        )}
        {state.kind === "loading" && (
          <div className="compare-picker-skel" aria-hidden="true">
            {[
              { code: "32%", title: "72%" },
              { code: "28%", title: "60%" },
              { code: "36%", title: "68%" },
              { code: "30%", title: "54%" },
            ].map((row, index) => (
              <div
                key={index}
                className="compare-picker-option compare-picker-skel-row"
              >
                <span className="compare-picker-option-main">
                  <span
                    className="picker-skel compare-picker-skel-code"
                    style={{ width: row.code }}
                  />
                  <span
                    className="picker-skel compare-picker-skel-title"
                    style={{ width: row.title }}
                  />
                </span>
                <span className="picker-skel compare-picker-skel-spark" />
              </div>
            ))}
          </div>
        )}
        {state.kind === "failed" && (
          <p className="compare-picker-message">{labels.unavailable}</p>
        )}
        {state.kind === "ready" && courses.length === 0 && (
          <p className="compare-picker-message">{labels.noResults}</p>
        )}
        {courses.length > 0 && (
          <div id={listId} role="listbox" aria-label={labels.searchLabel}>
            {courses.map((course, index) => {
              const disabled = excludeCodes.includes(course.code);
              const codeText = courseCodeLabel(course);
              return (
                <button
                  key={course.id}
                  id={optionId(index)}
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  aria-disabled={disabled}
                  className={
                    disabled
                      ? "compare-picker-option is-disabled"
                      : "compare-picker-option"
                  }
                  onMouseEnter={() => {
                    setActive(index);
                  }}
                  onClick={() => {
                    pick(course);
                  }}
                >
                  <span className="compare-picker-option-main">
                    {codeText !== "" && (
                      <span className="compare-picker-option-code course-code">
                        {codeText}
                      </span>
                    )}
                    <span className="compare-picker-option-title">
                      {course.title}
                    </span>
                  </span>
                  <span className="compare-picker-option-right">
                    {disabled && (
                      <span className="compare-picker-badge">
                        {labels.current}
                      </span>
                    )}
                    <MiniGradeSpark
                      grades={course.grades}
                      label={labels.gradeDistribution}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="compare-picker-foot">
        <a className="compare-picker-browse" href={fallbackHref}>
          {labels.browseAll}
        </a>
      </div>
    </div>
  );
}
