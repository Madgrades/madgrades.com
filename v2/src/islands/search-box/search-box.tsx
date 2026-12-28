import type { TargetedKeyboardEvent } from "preact";
import { CloseButton } from "../close-button/close-button.tsx";
import "../../ui/primitives/close-button/close-button.css";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import { loadPage } from "../../ui/primitives/overlay/overlay-history.ts";
import { track } from "../../api/browser/analytics-events.ts";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import { suggestedSlugs } from "../../domain/course/course-tags.ts";
import {
  gpaGrades,
  gradedTotal,
  type Grades,
} from "../../domain/grades/grades.ts";
import type { TimeframePreset } from "../../domain/terms/timeframe.ts";
import {
  coursePath,
  designationListPath,
  instructorPath,
  majorPath,
  subjectPath,
} from "../../domain/url/entity-path.ts";
import {
  offeringLabel,
  roughly,
  type OfferingLabels,
} from "../../domain/course/course-cues.ts";
import {
  DesignationOptions,
  type DesignationLabels,
} from "./designation-options.tsx";
import { MajorOptions, type MajorLabels } from "./major-options.tsx";
import {
  loadExamples,
  loadSubjectNames,
  type SubjectNames,
} from "./lazy-data.ts";
import {
  bindMobileSearchViewport,
  courseCode,
  courseSuggestionCount,
  entitySuggestionCount,
  getCachedSuggestions,
  isCoarsePointer,
  isHighConfidenceMatch,
  isInOpenDialog,
  isPhoneViewport,
  moveActive,
  quickPickQueries,
  setCachedSuggestions,
  suggestionKindAt,
  wrapTabFocus,
  wrapTabInSheet,
  type Suggestions,
  type TryChip,
} from "./suggestions.ts";
import { injectStyle } from "../../ui/primitives/inject-style/inject-style.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";
import { sparkShape } from "../../ui/primitives/grade-spark/grade-spark-shape.ts";
import {
  formatCompactCount,
  formatCount,
  formatWholePercent,
} from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";
import {
  calendarShape,
  chevronLeftShape,
  chevronRightShape,
  searchShape,
  usersShape,
} from "../../ui/primitives/icon/icon-shapes.ts";
import { Icon } from "../icon/icon.tsx";
// What the server renders (the field, its buttons and the hero's chips) is
// styled with the page, so a tap before hydration already finds a styled
// box. The results, live preview and open states arrive with the script.
import "./search-box.css";
import searchBoxCss from "./search-box-open.css?inline";
// The suggestions' sparks show only in the open results, so their styles
// arrive with the script too.
import gradeSparkCss from "../../ui/primitives/grade-spark/grade-spark.css?inline";

if (typeof document !== "undefined") {
  // eslint-disable-next-line lingui/no-unlocalized-strings
  injectStyle("search-box", searchBoxCss);
  // eslint-disable-next-line lingui/no-unlocalized-strings
  injectStyle("grade-spark", gradeSparkCss);
}

/** The box's text, translated on the server so the island ships no catalog. */
export interface SearchBoxLabels
  extends DesignationLabels, MajorLabels, OfferingLabels {
  readonly label: string;
  readonly placeholder: string;
  readonly submit: string;
  /** The ✕ that empties the box. */
  readonly clear: string;
  /** Exits mobile focus mode on the hero search box. */
  readonly closeSearch: string;
  /** The suggestion groups' headings. */
  readonly courses: string;
  readonly otherMatches: string;
  readonly subjects: string;
  readonly instructors: string;
  readonly noResults: string;
  readonly noResultsHint: string;
  readonly unavailable: string;
  readonly tryLabel: string;
  readonly quickPicks: string;
  readonly gradesCount: string;
  readonly perYear: string;
  readonly previewChart: string;
  readonly oneResult: string;
  readonly resultsCount: string;
  readonly timeframeAll: string;
  readonly timeframe5y: string;
  readonly timeframe10y: string;
}

export interface SearchBoxProps {
  readonly variant: "header" | "hero";
  /**
   * Where the subject abbreviations for the suggestions' course codes are,
   * loaded when the box is first used so pages don't carry them.
   */
  readonly subjectNamesUrl: string;
  readonly labels: SearchBoxLabels;
  /** The page's locale, for the numbers inside the translated labels. */
  readonly locale?: Locale | undefined;
  readonly timeframe?: TimeframePreset | undefined;
  readonly initialQuery?: string;
  /** Focus the box when the page loads, as the home page's does. */
  readonly autoFocus?: boolean;
  /** Where the rotating examples typed into the hero's placeholder are. */
  readonly examplesUrl?: string;
  /** Server-chosen chips shown under the hero search box. */
  readonly tryChips?: readonly TryChip[];
  /** Kept on the results page while picking a course to compare with. */
  readonly compareWith?: string;
  /** Other fields a new search keeps, such as the search page's filters. */
  readonly keep?: readonly (readonly [string, string])[];
  /** Suggest lists of courses by catalog designation (Labs, `catalog-tags`). */
  readonly designations?: boolean;
  /** Suggest majors (Labs, `majors`). */
  readonly majors?: boolean;
  /** For tests and stories: the API to call instead of the real one. */
  readonly client?: BrowserApi;
}

const debounceMs = 80;

/**
 * How long the result count waits before it is announced, so a fast typist
 * hears one count when they pause instead of one per letter.
 */
const announceDelayMs = 500;

function timeframeLabel(
  preset: TimeframePreset | undefined,
  labels: SearchBoxLabels,
): string {
  switch (preset) {
    case "5y":
      return labels.timeframe5y;
    case "10y":
      return labels.timeframe10y;
    case "all":
    case undefined:
      return labels.timeframeAll;
  }
}

/**
 * The course search box: a plain GET form to /search that works without
 * JavaScript, plus live grade chart preview and suggestions once hydrated.
 */
export function SearchBox(props: SearchBoxProps) {
  const { variant, labels } = props;
  const id = useId();
  const [query, setQuery] = useState(props.initialQuery ?? "");
  const [suggestions, setSuggestions] = useState<Suggestions>({
    kind: "closed",
  });
  const [active, setActive] = useState(-1);
  // Whether the arrow keys (not the mouse) moved the highlight last; only
  // they draw a focus ring on it.
  const [keyboardActive, setKeyboardActive] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const [focused, setFocused] = useState(false);
  const [previewId, setPreviewId] = useState<string | undefined>(undefined);
  const [hoverPreviewId, setHoverPreviewId] = useState<string | undefined>(
    undefined,
  );
  const [subjects, setSubjects] = useState<SubjectNames>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(props.client);
  const formRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsPointerRef = useRef(false);
  // Set while focus is put back in the box, so it doesn't reopen the list.
  const restoringFocusRef = useRef(false);
  const placeholder = useTypedExample(props.examplesUrl) ?? labels.placeholder;

  const mobileFocused = variant === "hero" && focused;

  useEffect(() => {
    // The box is server-rendered and hydrates when the page is idle; keep
    // anything typed before then instead of resetting it.
    const input = inputRef.current;
    const typed = input?.value ?? "";
    const hasPreHydrationInput =
      typed !== "" && typed !== (props.initialQuery ?? "");
    const inputFocused = input !== null && document.activeElement === input;
    if (hasPreHydrationInput) {
      setTimeout(() => {
        if (
          variant === "hero" ||
          (inputFocused && isInOpenDialog(formRef.current))
        ) {
          setFocused(true);
        }
        setQuery(typed);
        search(typed, 0);
      });
    } else if (
      variant === "hero" &&
      inputFocused &&
      (isPhoneViewport() || isCoarsePointer())
    ) {
      // If the visitor tapped the home search box on a phone before hydration
      // finished, enter focus mode so the full-screen sheet opens.
      setFocused(true);
    } else if (
      variant === "hero" &&
      props.autoFocus === true &&
      !isPhoneViewport() &&
      !isCoarsePointer() &&
      (document.activeElement === null ||
        document.activeElement === document.body)
    ) {
      // Focus the home hero box on desktop only after hydration so phones never
      // flash a pre-hydration focus ring from an SSR autofocus attribute.
      input?.focus({ preventScroll: true });
    } else if (
      variant === "header" &&
      isInOpenDialog(formRef.current) &&
      inputFocused
    ) {
      // If the visitor tapped the mobile search icon before hydration finished,
      // sync focused state without stealing focus from the active input.
      setFocused(true);
    }
    return () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
    };
    // Runs once, on hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inModalDialog =
    variant === "header" && focused && isInOpenDialog(formRef.current);
  const loading = suggestions.kind === "loading";
  const open =
    loading ||
    suggestions.kind === "ready" ||
    suggestions.kind === "failed" ||
    (inModalDialog && query.trim() === "");

  useEffect(() => {
    const form = formRef.current;
    if (
      (!mobileFocused && !open) ||
      typeof window === "undefined" ||
      form === null
    ) {
      return;
    }
    return bindMobileSearchViewport(form, {
      lockScroll: mobileFocused,
      onOutsidePointer:
        variant === "hero" || !isInOpenDialog(form)
          ? () => {
              resultsPointerRef.current = false;
              setFocused(false);
              setSuggestions({ kind: "closed" });
            }
          : undefined,
    });
  }, [mobileFocused, open, variant]);

  useEffect(() => {
    // The home box's focus mode covers the page on phones, so Tab stays in it.
    const form = formRef.current;
    if (variant !== "hero" || !mobileFocused || form === null) {
      return undefined;
    }
    return wrapTabFocus(form, isPhoneViewport);
  }, [variant, mobileFocused]);

  useEffect(() => {
    // So does the header's search sheet, the dialog the box sits in on phones.
    const form = formRef.current;
    return variant === "header" && form !== null
      ? wrapTabInSheet(form)
      : undefined;
  }, [variant]);

  function search(text: string, delay = debounceMs) {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    const trimmed = text.trim();
    if (trimmed === "") {
      setSuggestions({ kind: "closed" });
      setPreviewId(undefined);
      setHoverPreviewId(undefined);
      return;
    }
    const cached = getCachedSuggestions(
      trimmed,
      props.compareWith,
      props.timeframe,
    );
    if (cached !== undefined) {
      setPreviewId(cached.courses[0]?.id);
      setHoverPreviewId(undefined);
      setSuggestions({
        kind: "ready",
        query: trimmed,
        ...cached,
      });
      setActive(-1);
      void loadSubjectNames(props.subjectNamesUrl).then((names) => {
        setSubjects(names);
      });
      return;
    }
    setSuggestions({ kind: "loading", query: trimmed });
    const run = () => {
      const controller = new AbortController();
      requestRef.current = controller;
      clientRef.current ??= createBrowserApi();
      const client = clientRef.current;

      const suggestPromise = client.suggest(
        trimmed,
        controller.signal,
        undefined,
        props.timeframe,
        {
          designations: props.designations === true,
          majors: props.majors === true,
        },
      );
      const namesPromise = loadSubjectNames(props.subjectNamesUrl);

      void suggestPromise.then(
        (result) => {
          if (controller.signal.aborted) {
            return;
          }
          // While comparing, only a course can be picked.
          const nextSubjects =
            props.compareWith === undefined
              ? result.subjects.slice(0, entitySuggestionCount)
              : [];
          const nextInstructors =
            props.compareWith === undefined
              ? result.instructors.slice(0, entitySuggestionCount)
              : [];
          const nextDesignations =
            props.compareWith === undefined && props.designations === true
              ? result.designations
              : [];
          const lead =
            nextDesignations.length > 0 && result.designationsLead === true;
          const nextMajors =
            props.compareWith === undefined && props.majors === true
              ? result.majors && {
                  ...result.majors,
                  majors: result.majors.majors.slice(0, entitySuggestionCount),
                }
              : undefined;
          setPreviewId(result.courses[0]?.id);
          setHoverPreviewId(undefined);
          setCachedSuggestions(
            trimmed,
            props.compareWith,
            {
              courses: result.courses,
              subjects: nextSubjects,
              instructors: nextInstructors,
              designations: nextDesignations,
              designationsLead: lead,
              majors: nextMajors,
            },
            props.timeframe,
          );
          setSuggestions({
            kind: "ready",
            query: trimmed,
            courses: result.courses,
            subjects: nextSubjects,
            instructors: nextInstructors,
            designations: nextDesignations,
            designationsLead: lead,
            majors: nextMajors,
          });
          setActive(-1);
          void namesPromise.then((names) => {
            if (!controller.signal.aborted) {
              setSubjects(names);
            }
          });
        },
        () => {
          if (!controller.signal.aborted) {
            setSuggestions({ kind: "failed", query: trimmed });
          }
        },
      );
    };
    if (delay === 0) {
      run();
    } else {
      timerRef.current = setTimeout(run, delay);
    }
  }

  /** Closes the list, dropping any lookup still on its way. */
  function close() {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    setSuggestions({ kind: "closed" });
    setActive(-1);
  }

  /**
   * Leaves the hero's phone focus mode. From the keyboard, focus goes back
   * to the box so it isn't lost on the page; a tap drops it, so the phone's
   * keyboard doesn't open again.
   */
  function closeFocus(fromKeyboard: boolean) {
    setFocused(false);
    close();
    if (fromKeyboard) {
      restoringFocusRef.current = true;
      inputRef.current?.focus();
    } else {
      inputRef.current?.blur();
    }
  }

  const hrefOf = (course: CourseSuggestion) =>
    props.compareWith === undefined
      ? coursePath(course)
      : `/courses/${props.compareWith}?compareWith=${course.code}`;
  const ready = suggestions.kind === "ready" ? suggestions : undefined;
  const subjectOptions: readonly Subject[] = ready?.subjects ?? [];
  const instructorOptions: readonly Instructor[] = ready?.instructors ?? [];
  const designationOptions = ready?.designations ?? [];
  const majorOptions = (ready?.majors?.majors ?? []).slice(
    0,
    entitySuggestionCount,
  );
  // Majors the words name outright, degree and all, come first.
  const majorsLead = ready?.majors?.lead === true && majorOptions.length > 0;
  const courses = (ready?.courses ?? []).slice(
    0,
    courseSuggestionCount(
      subjectOptions.length +
        instructorOptions.length +
        designationOptions.length +
        majorOptions.length,
      ready?.courses.length ?? 0,
    ),
  );
  const activePreviewId = hoverPreviewId ?? previewId;
  const previewCourse =
    courses.find((course) => course.id === activePreviewId) ?? courses[0];
  // The catalog lists the words name come first; otherwise last.
  const listsLead = ready?.designationsLead === true;
  // Under lists, a course drawn large would read as one of theirs, so every
  // course is a plain row.
  const hasLive = !listsLead && previewCourse?.grades?.kind === "graded";
  const topHasLive = courses[0]?.grades?.kind === "graded";
  const otherCourses = hasLive && topHasLive ? courses.slice(1) : courses;
  const highConfidence = isHighConfidenceMatch(
    query,
    courses,
    subjectOptions,
    instructorOptions,
    subjects,
  );
  const designationHrefs = designationOptions.map((designation) =>
    designationListPath(suggestedSlugs(designation), props.keep),
  );
  const majorHrefs = majorOptions.map((major) => majorPath(major.slug));
  // One list for the arrow keys, in the order the options are drawn: majors
  // and lists that lead, the live preview card (when shown), other matches,
  // subjects, instructors, then majors and lists that don't lead.
  const hrefs = [
    ...(majorsLead ? majorHrefs : []),
    ...(listsLead ? designationHrefs : []),
    ...(hasLive ? [hrefOf(previewCourse)] : []),
    ...otherCourses.map((course) => hrefOf(course)),
    ...subjectOptions.map((subject) => subjectPath(subject)),
    ...instructorOptions.map((instructor) => instructorPath(instructor)),
    ...(majorsLead ? [] : majorHrefs),
    ...(listsLead ? [] : designationHrefs),
  ];
  const leadingMajors = majorsLead ? majorOptions.length : 0;
  const previewIndex =
    leadingMajors + (listsLead ? designationOptions.length : 0);
  const otherStart = previewIndex + (hasLive ? 1 : 0);
  const subjectStart = otherStart + otherCourses.length;
  const instructorStart = subjectStart + subjectOptions.length;
  const majorStart = majorsLead
    ? 0
    : instructorStart + instructorOptions.length;
  const designationStart = listsLead
    ? leadingMajors
    : instructorStart +
      instructorOptions.length +
      (majorsLead ? 0 : majorOptions.length);
  const hasList =
    otherCourses.length > 0 ||
    subjectOptions.length > 0 ||
    instructorOptions.length > 0 ||
    (majorOptions.length > 0 && !majorsLead) ||
    (designationOptions.length > 0 && !listsLead);
  const empty = hrefs.length === 0;
  const grouped =
    subjectOptions.length +
      instructorOptions.length +
      designationOptions.length +
      majorOptions.length >
    0;
  const showQuickPicks =
    inModalDialog && suggestions.kind === "closed" && query.trim() === "";
  // The list is a listbox only while it has options to choose (or they are
  // loading); a message alone is announced through the live region instead.
  const expanded = loading || (ready !== undefined && !empty);
  const activeId = expanded && active >= 0 ? optionId(active) : undefined;
  const listId = `${id}-list`;
  function optionId(index: number): string {
    return `${id}-option-${String(index)}`;
  }

  const spoken =
    suggestions.kind === "failed"
      ? labels.unavailable
      : ready === undefined
        ? ""
        : empty
          ? labels.noResults
          : hrefs.length === 1
            ? labels.oneResult
            : fillTemplate(labels.resultsCount, {
                count: String(hrefs.length),
              });
  useEffect(() => {
    // Cleared at once, so the same count is announced again next time.
    if (spoken === "") {
      setAnnouncement("");
      return undefined;
    }
    const timer = setTimeout(() => {
      setAnnouncement(spoken);
    }, announceDelayMs);
    return () => {
      clearTimeout(timer);
    };
  }, [spoken]);

  /** Highlights an option by index, as the mouse does on hover. */
  function hover(index: number) {
    return (event: PointerEvent) => {
      if (event.pointerType === "mouse" && index !== active) {
        setActive(index);
        setKeyboardActive(false);
      }
    };
  }

  function pickSample(event: { preventDefault: () => void }, sample: string) {
    event.preventDefault();
    if (variant === "hero") {
      setFocused(true);
    }
    setQuery(sample);
    search(sample, 0);
    inputRef.current?.focus();
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    // Keys typed into an input method (such as pinyin) pick its candidates.
    // Safari sends the Enter that ends one as keyCode 229 after
    // compositionend, so isComposing alone misses it.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!expanded) {
        // Down opens the list again after Escape closed it.
        if (event.key === "ArrowDown" && query.trim() !== "") {
          search(query, 0);
        }
        return;
      }
      const next = moveActive(active, hrefs.length, event.key);
      setActive(next);
      setKeyboardActive(true);
      setHoverPreviewId(undefined);
      if (next >= otherStart && next < subjectStart) {
        const pickedCourse = otherCourses[next - otherStart];
        if (pickedCourse !== undefined) {
          setPreviewId(pickedCourse.id);
        }
      } else if (next === previewIndex && hasLive && topHasLive) {
        setPreviewId(courses[0]?.id);
      }
      const option = document.getElementById(optionId(next));
      if (option !== null && "scrollIntoView" in option) {
        option.scrollIntoView({ block: "nearest" });
      }
    } else if (event.key === "Escape") {
      // First Escape closes the list (and the hero's phone focus mode), the
      // next clears the text; after that it is the page's, as in a dialog.
      if (suggestions.kind !== "closed" || mobileFocused) {
        event.preventDefault();
        if (variant === "hero") {
          setFocused(false);
        }
        close();
      } else if (query !== "") {
        event.preventDefault();
        setQuery("");
        setPreviewId(undefined);
        setHoverPreviewId(undefined);
      }
    } else if (event.key === "Tab") {
      // Tab moves on without choosing: the options are links to pages, so
      // Tab never navigates, as on most search boxes.
      close();
    } else if (event.key === "Enter") {
      if (active >= 0) {
        const href = hrefs[active];
        if (href !== undefined) {
          event.preventDefault();
          trackChoice(active);
          loadPage(href, event.currentTarget);
        }
      } else if (highConfidence && courses[0] !== undefined) {
        event.preventDefault();
        track({
          name: "search_submit",
          params: { search_box: variant, search_target: "top_match" },
        });
        loadPage(hrefOf(courses[0]), event.currentTarget);
      }
    }
  }

  function trackChoice(index: number) {
    track({
      name: "suggestion_choose",
      params: {
        search_box: variant,
        suggestion_kind:
          index >= majorStart && index < majorStart + majorOptions.length
            ? "major"
            : listsLead && index < previewIndex
              ? "designation"
              : suggestionKindAt(
                  index,
                  subjectStart,
                  instructorStart,
                  listsLead ? Number.POSITIVE_INFINITY : designationStart,
                ),
      },
    });
  }

  return (
    <form
      ref={formRef}
      className={[
        "search-box",
        `search-box-${variant}`,
        mobileFocused ? "is-focused" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      action="/search"
      method="get"
      role="search"
      aria-busy={suggestions.kind === "loading"}
      onSubmit={() => {
        track({
          name: "search_submit",
          params: { search_box: variant, search_target: "results" },
        });
      }}
    >
      <div className="search-box-bar">
        {variant === "hero" && (
          <button
            type="button"
            className="search-box-back"
            aria-label={labels.closeSearch}
            onClick={(event) => {
              // A click from Enter or Space has no pointer detail.
              closeFocus(event.detail === 0);
            }}
          >
            <Icon shape={chevronLeftShape} size={20} />
          </button>
        )}
        <div className="search-box-field">
          <label className="visually-hidden" htmlFor={`${id}-input`}>
            {labels.label}
          </label>
          <input
            ref={inputRef}
            id={`${id}-input`}
            className="search-box-input"
            // type=search, so Chrome on Android offers no saved passwords,
            // addresses or cards here (#684). Preact types a search combobox
            // as having a list; it has none.
            type="search"
            list={undefined}
            name="query"
            enterKeyHint="search"
            autoComplete="off"
            // Hero omits SSR autofocus so phones never flash a pre-hydration focus ring;
            // header keeps it on empty /search.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={variant === "hero" ? undefined : props.autoFocus}
            placeholder={placeholder}
            value={query}
            role="combobox"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            onClick={() => {
              if (variant === "hero") {
                setFocused(true);
                if (document.activeElement !== inputRef.current) {
                  inputRef.current?.focus();
                }
              }
            }}
            onInput={(event) => {
              if (variant === "hero") {
                setFocused(true);
              }
              setQuery(event.currentTarget.value);
              // An input method's half-typed text (such as pinyin) is not a
              // query yet; compositionend searches for what it produced.
              if (!(event as InputEvent).isComposing) {
                search(event.currentTarget.value);
              }
            }}
            onCompositionEnd={(event) => {
              search(event.currentTarget.value);
            }}
            onKeyDown={onKeyDown}
            onFocus={() => {
              resultsPointerRef.current = false;
              if (restoringFocusRef.current) {
                restoringFocusRef.current = false;
                return;
              }
              if (variant === "header") {
                setFocused(true);
              }
              // Restore suggestions if focus returns to a mobile overlay or edited query after a blur.
              const trimmed = query.trim();
              if (
                suggestions.kind === "closed" &&
                trimmed !== "" &&
                (variant === "hero" ||
                  isInOpenDialog(formRef.current) ||
                  trimmed !== (props.initialQuery ?? "").trim())
              ) {
                search(trimmed, 0);
              }
              // Fetched while the visitor types, so suggestions don't wait on it.
              void loadSubjectNames(props.subjectNamesUrl);
            }}
            onBlur={(event) => {
              if (resultsPointerRef.current) {
                resultsPointerRef.current = false;
                return;
              }
              const next = event.relatedTarget;
              const insideForm =
                next instanceof Node &&
                event.currentTarget.form?.contains(next) === true;
              if (insideForm) {
                return;
              }
              // Keep mobile overlays (hero focus mode or open header search dialog) intact when
              // switching tabs/apps or tapping non-focusable areas; close via Back or dialog close.
              if (
                (variant === "hero" || isInOpenDialog(formRef.current)) &&
                next === null
              ) {
                return;
              }
              setFocused(false);
              close();
            }}
          />
          {query !== "" && (
            <CloseButton
              size="field"
              className="search-box-clear"
              label={labels.clear}
              onClick={() => {
                setQuery("");
                setPreviewId(undefined);
                setHoverPreviewId(undefined);
                close();
                inputRef.current?.focus();
              }}
            />
          )}
          <button
            className="search-box-submit"
            type="submit"
            aria-label={labels.submit}
          >
            {suggestions.kind === "loading" ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <Icon shape={searchShape} size={16} />
            )}
          </button>
        </div>
      </div>
      {variant === "hero" && (
        <div
          className="search-box-try"
          aria-hidden={open || undefined}
          style={
            open ? { visibility: "hidden", pointerEvents: "none" } : undefined
          }
        >
          <span className="search-box-try-label">{labels.tryLabel}:</span>
          {(
            props.tryChips ??
            quickPickQueries.map((label): TryChip => ({ kind: "query", label }))
          ).map((chip) =>
            chip.kind === "link" ? (
              <a
                key={`link:${chip.href}`}
                className="search-box-try-chip"
                href={chip.href}
                tabIndex={open ? -1 : undefined}
              >
                {chip.label}
              </a>
            ) : (
              <a
                key={`query:${chip.label}`}
                className="search-box-try-chip"
                href={`/search?query=${encodeURIComponent(chip.label)}`}
                tabIndex={open ? -1 : undefined}
                onClick={(event) => {
                  pickSample(event, chip.label);
                }}
              >
                {chip.label}
              </a>
            ),
          )}
        </div>
      )}
      {props.compareWith !== undefined && (
        <input type="hidden" name="compareWith" value={props.compareWith} />
      )}
      {props.keep?.map(([name, value]) => (
        <input
          key={`${name}=${value}`}
          type="hidden"
          name={name}
          value={value}
        />
      ))}
      {/* Clicks only count choices; the keyboard picks in onKeyDown. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div
        className={[
          "search-box-results",
          hasLive || loading ? "has-live" : "",
          hasList || loading ? "has-list" : "",
          listsLead || majorsLead ? "has-lead" : "",
          loading ? "is-loading" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        id={listId}
        role={expanded ? "listbox" : undefined}
        aria-label={expanded ? labels.label : undefined}
        aria-busy={loading || undefined}
        data-kb={keyboardActive || undefined}
        tabIndex={-1}
        hidden={!open}
        onMouseDown={() => {
          resultsPointerRef.current = true;
        }}
        onMouseUp={() => {
          resultsPointerRef.current = false;
        }}
        onClick={(event) => {
          // An option's id ends in its index in the list.
          const option =
            event.target instanceof Element
              ? event.target.closest('a[role="option"]')
              : null;
          const index = Number(option?.id.slice(`${id}-option-`.length));
          if (option !== null && Number.isInteger(index)) {
            trackChoice(index);
          }
        }}
      >
        {showQuickPicks && (
          <div className="search-box-quick">
            <span className="search-box-quick-label">{labels.quickPicks}</span>
            <div className="search-box-quick-chips">
              {quickPickQueries.map((sample) => (
                <a
                  key={sample}
                  className="search-box-quick-chip"
                  href={`/search?query=${encodeURIComponent(sample)}`}
                  onClick={(event) => {
                    pickSample(event, sample);
                  }}
                >
                  {sample}
                </a>
              ))}
            </div>
          </div>
        )}
        {suggestions.kind === "failed" && (
          <p className="search-box-message">{labels.unavailable}</p>
        )}
        {suggestions.kind === "ready" && empty && (
          <div className="search-box-message">
            <strong>{labels.noResults}</strong>
            <span>{labels.noResultsHint}</span>
          </div>
        )}
        {loading && <SearchBoxSkeleton />}
        {majorsLead && (
          <div className="search-box-lead">
            <MajorOptions
              id={id}
              majors={majorOptions}
              start={majorStart}
              active={active}
              labels={labels}
              hover={hover}
            />
          </div>
        )}
        {listsLead && (
          <div className="search-box-lead">
            <DesignationOptions
              id={id}
              designations={designationOptions}
              start={designationStart}
              active={active}
              labels={labels}
              keep={props.keep}
              hover={hover}
            />
          </div>
        )}
        {hasLive && (
          <LiveCourseChart
            id={optionId(previewIndex)}
            selected={active === previewIndex}
            onPointerMove={hover(previewIndex)}
            confident={highConfidence && previewCourse.id === courses[0]?.id}
            course={previewCourse}
            href={hrefOf(previewCourse)}
            subjects={subjects}
            labels={labels}
            locale={props.locale}
          />
        )}
        <div className="search-box-list" hidden={loading}>
          {otherCourses.length > 0 && (
            <div role="group" aria-labelledby={`${id}-courses`}>
              <div
                id={`${id}-courses`}
                className="search-box-group"
                role="presentation"
                hidden={!hasLive && !grouped ? true : undefined}
              >
                {hasLive || listsLead ? labels.otherMatches : labels.courses}
              </div>
              {otherCourses.map((course, index) => {
                const isPreview = course.id === previewCourse?.id;
                const optionIndex = otherStart + index;
                return (
                  <div key={course.id} className="search-box-option-wrap">
                    <a
                      id={optionId(optionIndex)}
                      role="option"
                      aria-selected={optionIndex === active}
                      lang="en"
                      tabIndex={-1}
                      className="search-box-option search-box-option-course"
                      href={hrefOf(course)}
                      onPointerMove={hover(optionIndex)}
                    >
                      {/* The spaces between the flex items aren't drawn, but
                          keep the words apart in the option's name. */}
                      <span className="search-box-option-main">
                        <span className="search-box-title">{course.title}</span>{" "}
                        <span className="search-box-meta">
                          <span className="search-box-code">
                            {courseCode(course, subjects)}
                          </span>{" "}
                          {course.lastTermLabel !== undefined && (
                            <span className="search-box-level">
                              {course.lastTermLabel}
                            </span>
                          )}
                        </span>
                      </span>
                    </a>
                    {!listsLead && (
                      <SuggestionSpark
                        grades={course.grades}
                        label={`${labels.previewChart}: ${course.title}`}
                        pressed={isPreview}
                        onHoverStart={() => {
                          setHoverPreviewId(course.id);
                        }}
                        onHoverEnd={() => {
                          setHoverPreviewId((current) =>
                            current === course.id ? undefined : current,
                          );
                        }}
                        onToggle={() => {
                          setHoverPreviewId(undefined);
                          setPreviewId((current) =>
                            current === course.id ? courses[0]?.id : course.id,
                          );
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {subjectOptions.length > 0 && (
            <div role="group" aria-labelledby={`${id}-subjects`}>
              <div
                id={`${id}-subjects`}
                className="search-box-group"
                role="presentation"
              >
                {labels.subjects}
              </div>
              {subjectOptions.map((subject, index) => {
                const at = subjectStart + index;
                return (
                  <a
                    key={subject.code}
                    id={optionId(at)}
                    role="option"
                    aria-selected={at === active}
                    lang="en"
                    tabIndex={-1}
                    className="search-box-option"
                    href={subjectPath(subject)}
                    onPointerMove={hover(at)}
                  >
                    <span className="search-box-title">{subject.name}</span>{" "}
                    <span className="search-box-code">
                      {subject.abbreviation}
                    </span>
                  </a>
                );
              })}
            </div>
          )}
          {instructorOptions.length > 0 && (
            <div role="group" aria-labelledby={`${id}-instructors`}>
              <div
                id={`${id}-instructors`}
                className="search-box-group"
                role="presentation"
              >
                {labels.instructors}
              </div>
              {instructorOptions.map((instructor, index) => {
                const at = instructorStart + index;
                return (
                  <a
                    key={instructor.id}
                    id={optionId(at)}
                    role="option"
                    aria-selected={at === active}
                    lang="en"
                    tabIndex={-1}
                    className="search-box-option"
                    href={instructorPath(instructor)}
                    onPointerMove={hover(at)}
                  >
                    <span className="search-box-title">{instructor.name}</span>
                  </a>
                );
              })}
            </div>
          )}
          {majorOptions.length > 0 && !majorsLead && (
            <MajorOptions
              id={id}
              majors={majorOptions}
              start={majorStart}
              active={active}
              labels={labels}
              hover={hover}
            />
          )}
          {designationOptions.length > 0 && !listsLead && (
            <DesignationOptions
              id={id}
              designations={designationOptions}
              start={designationStart}
              active={active}
              labels={labels}
              keep={props.keep}
              hover={hover}
            />
          )}
        </div>
      </div>
      <div
        className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </form>
  );
}

/** Mock skeleton blocks shown while query suggestions load without flashing closed. */
function SearchBoxSkeleton() {
  const barHeights = [58, 36, 74, 42, 30, 18, 10] as const;
  const rows = [
    { titleWidth: "74%", metaWidth: "46%" },
    { titleWidth: "60%", metaWidth: "54%" },
    { titleWidth: "68%", metaWidth: "42%" },
  ] as const;

  return (
    <>
      <div className="search-box-live search-box-skel-live" aria-hidden="true">
        <div className="search-box-live-head">
          <div className="search-box-live-titles">
            <span className="picker-skel search-box-skel-code" />
            <span className="picker-skel search-box-skel-title" />
          </div>
        </div>
        <div className="search-box-live-cues">
          <span className="picker-skel search-box-skel-chip" />
          <span className="picker-skel search-box-skel-chip" />
        </div>
        <div className="search-box-live-bars">
          {barHeights.map((height, index) => (
            <div key={index} className="search-box-live-col">
              <div className="search-box-live-track">
                <div
                  className="picker-skel search-box-skel-bar"
                  style={{ height: `${String(height)}%` }}
                />
              </div>
              <span className="picker-skel search-box-skel-grade" />
            </div>
          ))}
        </div>
        <div className="search-box-live-foot">
          <span className="picker-skel search-box-skel-foot" />
        </div>
      </div>
      <div className="search-box-list search-box-skel-list" aria-hidden="true">
        <div className="search-box-group" role="presentation">
          <span className="picker-skel search-box-skel-group" />
        </div>
        {rows.map((row, index) => (
          <div
            key={index}
            className="search-box-option search-box-option-course search-box-skel-row"
          >
            <span className="search-box-option-main">
              <span
                className="picker-skel search-box-skel-row-title"
                style={{ width: row.titleWidth }}
              />
              <span
                className="picker-skel search-box-skel-row-meta"
                style={{ width: row.metaWidth }}
              />
            </span>
            <span className="picker-skel search-box-skel-spark" />
          </div>
        ))}
      </div>
    </>
  );
}

/** Compact live grade distribution card pinned above or beside suggestions. */
function LiveCourseChart(props: {
  readonly id: string;
  readonly selected: boolean;
  readonly onPointerMove: (event: PointerEvent) => void;
  readonly confident: boolean;
  readonly course: CourseSuggestion;
  readonly href: string;
  readonly subjects: SubjectNames;
  readonly labels: SearchBoxLabels;
  readonly locale: Locale | undefined;
}) {
  const { id, selected, onPointerMove, confident, course, href, subjects } =
    props;
  const { labels, locale } = props;
  if (course.grades?.kind !== "graded") {
    return null;
  }
  const counts = course.grades.counts;
  const total = gradedTotal(counts);
  if (total === 0) {
    return null;
  }
  const peak = Math.max(...gpaGrades.map((grade) => counts[grade]), 1);
  const perYear =
    course.gradedPerYear !== undefined ? roughly(course.gradedPerYear) : 0;
  const code = courseCode(course, subjects);

  return (
    <a
      id={id}
      role="option"
      aria-selected={selected}
      className={["search-box-live", confident ? "is-confident" : ""]
        .filter(Boolean)
        .join(" ")}
      href={href}
      tabIndex={-1}
      onPointerMove={onPointerMove}
      // Named by its text, code and title first; the bars are drawing only.
    >
      <div className="search-box-live-head">
        <div className="search-box-live-titles">
          <span className="search-box-live-code" lang="en">
            {code}
          </span>{" "}
          <span className="search-box-live-title" lang="en">
            {course.title}
          </span>
        </div>
        <Icon
          shape={chevronRightShape}
          size={18}
          className="search-box-live-chevron"
        />
      </div>
      {(course.offering !== undefined || perYear > 0) && (
        <div className="search-box-live-cues">
          {course.offering !== undefined && (
            <span className="search-box-live-cue">
              <Icon
                shape={calendarShape}
                size={13}
                className="search-box-live-cue-icon"
              />
              <span>{offeringLabel(course.offering, labels)}</span>
            </span>
          )}
          {course.offering !== undefined && perYear > 0 && (
            <>
              {" "}
              <span className="search-box-live-sep" aria-hidden="true">
                ·
              </span>{" "}
            </>
          )}
          {perYear > 0 && (
            <span className="search-box-live-cue">
              <Icon
                shape={usersShape}
                size={13}
                className="search-box-live-cue-icon"
              />
              <span>
                {fillTemplate(labels.perYear, {
                  count: formatCount(perYear, locale),
                })}
              </span>
            </span>
          )}
        </div>
      )}
      <div className="search-box-live-bars" aria-hidden="true">
        {gpaGrades.map((grade) => {
          const count = counts[grade];
          const barPct =
            count === 0 ? 0 : Math.max(6, Math.round((count / peak) * 100));
          return (
            <div key={grade} className="search-box-live-col">
              <span className="search-box-live-pct">
                {formatWholePercent(count / total, locale)}
              </span>
              <div className="search-box-live-track">
                <div
                  className="search-box-live-bar"
                  style={{ height: `${String(barPct)}%` }}
                />
              </div>
              <span className="search-box-live-grade">{grade}</span>
            </div>
          );
        })}
      </div>
      <div className="search-box-live-foot">
        <span className="search-box-live-scope">
          <span>{timeframeLabel(course.gradesTimeframe, labels)}</span>{" "}
          <span className="search-box-live-sep" aria-hidden="true">
            ·
          </span>{" "}
          <span>
            {fillTemplate(labels.gradesCount, {
              count: formatCompactCount(total, locale),
            })}
          </span>
        </span>{" "}
        {course.lastTermLabel !== undefined && (
          <span>{course.lastTermLabel}</span>
        )}
      </div>
    </a>
  );
}

/**
 * Types the examples into the placeholder one letter at a time, as today's
 * home page does, once they have loaded. Without examples it does nothing;
 * with reduced motion it shows the first one.
 */
function useTypedExample(examplesUrl: string | undefined): string | undefined {
  const [text, setText] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (examplesUrl === undefined) {
      return undefined;
    }
    let stopped = false;
    let handle: ReturnType<typeof setTimeout> | undefined;
    void loadExamples(examplesUrl).then((examples) => {
      if (stopped || examples.length === 0) {
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setText(examples[0]);
        return;
      }
      const order = [...examples].sort(() => Math.random() - 0.5);
      let index = 0;
      let length = 0;
      let deleting = false;
      const step = () => {
        const full = order[index % order.length] ?? "";
        length += deleting ? -1 : 1;
        setText(full.slice(0, length));
        let delay = deleting ? 30 : 150;
        if (!deleting && length >= full.length) {
          deleting = true;
          delay = 2000;
        } else if (deleting && length <= 0) {
          deleting = false;
          index += 1;
          delay = 500;
        }
        handle = setTimeout(step, delay);
      };
      handle = setTimeout(step, 500);
    });
    return () => {
      stopped = true;
      clearTimeout(handle);
    };
  }, [examplesUrl]);

  return text;
}

/** Interactive seven-bar distribution thumbnail beside graded course suggestions. */
function SuggestionSpark(props: {
  readonly grades: Grades | undefined;
  readonly label: string;
  readonly pressed: boolean;
  readonly onHoverStart: () => void;
  readonly onHoverEnd: () => void;
  readonly onToggle: () => void;
}) {
  const { grades, label, pressed, onHoverStart, onHoverEnd, onToggle } = props;
  if (grades?.kind !== "graded") {
    return null;
  }
  const shape = sparkShape(grades, { width: 56, height: 22 });
  if (shape === undefined) {
    return null;
  }
  return (
    // A pointer shortcut for what the arrow keys already do (they move the
    // preview), kept out of the tab order and the listbox's children, which
    // may only be options.
    <button
      type="button"
      className="search-box-spark-btn"
      aria-label={label}
      aria-pressed={pressed}
      aria-hidden="true"
      tabIndex={-1}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          onHoverStart();
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          onHoverEnd();
        }
      }}
      onClick={onToggle}
    >
      <svg
        // As ui/grade-spark's class list: faded under fewGradesBelow grades.
        className={shape.few ? "grade-spark few" : "grade-spark"}
        width={shape.width}
        height={shape.height}
        viewBox={`0 0 ${String(shape.width)} ${String(shape.height)}`}
        aria-hidden="true"
      >
        <line
          className="grade-spark-base"
          x1="0"
          x2={shape.width}
          y1={shape.height - 0.5}
          y2={shape.height - 0.5}
        />
        {shape.bars.map((b) => (
          <rect
            key={b.grade}
            x={b.x}
            y={b.y}
            width={shape.barWidth}
            height={b.h}
            rx="1"
          />
        ))}
      </svg>
    </button>
  );
}
