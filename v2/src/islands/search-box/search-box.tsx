import type { TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type { Course } from "../../domain/course/course.ts";
import { coursePath } from "../../domain/url/entity-path.ts";
import { formatShortGpa } from "../../i18n/format.ts";
import { courseCode, moveActive, type Suggestions } from "./suggestions.ts";
import "./search-box.css";

/** The box's text, translated on the server so the island ships no catalog. */
export interface SearchBoxLabels {
  readonly label: string;
  readonly placeholder: string;
  readonly submit: string;
  readonly noResults: string;
  readonly noResultsHint: string;
  readonly unavailable: string;
}

export interface SearchBoxProps {
  readonly variant: "header" | "hero";
  /** Subject abbreviations by code, for the suggestions' course codes. */
  readonly subjects: Readonly<Record<string, string>>;
  readonly labels: SearchBoxLabels;
  readonly initialQuery?: string;
  /** Focus the box when the page loads, as the home page's does. */
  readonly autoFocus?: boolean;
  /** Rotating examples typed into the hero's placeholder. */
  readonly examples?: readonly string[];
  /** Kept on the results page while picking a course to compare with. */
  readonly compareWith?: string;
  /** For tests and stories: the API to call instead of the real one. */
  readonly client?: BrowserApi;
}

const debounceMs = 200;

/**
 * The course search box: a plain GET form to /search that works without
 * JavaScript, plus suggestions as you type once hydrated.
 */
export function SearchBox(props: SearchBoxProps) {
  const { variant, labels, subjects } = props;
  const id = useId();
  const [query, setQuery] = useState(props.initialQuery ?? "");
  const [suggestions, setSuggestions] = useState<Suggestions>({
    kind: "closed",
  });
  const [active, setActive] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(props.client);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const placeholder = useTypedExample(props.examples) ?? labels.placeholder;

  useEffect(() => {
    // The box is server-rendered and hydrates when the page is idle; keep
    // anything typed before then instead of resetting it.
    const typed = inputRef.current?.value ?? "";
    if (typed !== "" && typed !== (props.initialQuery ?? "")) {
      setTimeout(() => {
        setQuery(typed);
        search(typed);
      });
    }
    return () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
    };
    // Runs once, on hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function search(text: string) {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    const trimmed = text.trim();
    if (trimmed === "") {
      setSuggestions({ kind: "closed" });
      return;
    }
    setSuggestions({ kind: "loading", query: trimmed });
    timerRef.current = setTimeout(() => {
      const controller = new AbortController();
      requestRef.current = controller;
      clientRef.current ??= createBrowserApi();
      clientRef.current.searchCourses(trimmed, controller.signal).then(
        (courses) => {
          setSuggestions({ kind: "ready", query: trimmed, courses });
          setActive(-1);
        },
        () => {
          if (!controller.signal.aborted) {
            setSuggestions({ kind: "failed", query: trimmed });
          }
        },
      );
    }, debounceMs);
  }

  const courses = suggestions.kind === "ready" ? suggestions.courses : [];
  const open = suggestions.kind === "ready" || suggestions.kind === "failed";
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${String(index)}`;
  const hrefOf = (course: Course) =>
    props.compareWith === undefined
      ? coursePath(course)
      : `/courses/${props.compareWith}?compareWith=${course.code}`;

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive(moveActive(active, courses.length, event.key));
    } else if (event.key === "Escape") {
      setSuggestions({ kind: "closed" });
    } else if (event.key === "Enter" && active >= 0) {
      const course = courses[active];
      if (course !== undefined) {
        event.preventDefault();
        window.location.assign(hrefOf(course));
      }
    }
  }

  return (
    <form
      className={`search-box search-box-${variant}`}
      action="/search"
      method="get"
      role="search"
      aria-busy={suggestions.kind === "loading"}
    >
      <label className="visually-hidden" htmlFor={`${id}-input`}>
        {labels.label}
      </label>
      <input
        ref={inputRef}
        id={`${id}-input`}
        className="search-box-input"
        name="query"
        enterKeyHint="search"
        autoComplete="off"
        // Only the home page's box asks for it, as v1's did: it's the page's one task.
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus={props.autoFocus}
        placeholder={placeholder}
        value={query}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
          search(event.currentTarget.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (!(
            next instanceof Node &&
            event.currentTarget.form?.contains(next) === true
          )) {
            setSuggestions({ kind: "closed" });
          }
        }}
      />
      {props.compareWith !== undefined && (
        <input type="hidden" name="compareWith" value={props.compareWith} />
      )}
      <button
        className="search-box-submit"
        type="submit"
        aria-label={labels.submit}
      >
        {suggestions.kind === "loading" ? (
          <span className="spinner" aria-hidden="true" />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle
              cx="11"
              cy="11"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              d="m20 20-3.5-3.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
      <div
        className="search-box-results"
        id={listId}
        role="listbox"
        hidden={!open}
      >
        {suggestions.kind === "failed" && (
          <p className="search-box-message">{labels.unavailable}</p>
        )}
        {suggestions.kind === "ready" && courses.length === 0 && (
          <div className="search-box-message">
            <strong>{labels.noResults}</strong>
            <span>{labels.noResultsHint}</span>
          </div>
        )}
        {courses.map((course, index) => (
          <a
            key={course.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            className="search-box-option"
            href={hrefOf(course)}
          >
            <span className="search-box-option-top">
              <span className="search-box-title">{course.title}</span>
              {course.gpa !== undefined && (
                <span className="search-box-gpa">
                  {formatShortGpa(course.gpa)}
                </span>
              )}
            </span>
            <span className="search-box-code">
              {courseCode(course, subjects)}
            </span>
          </a>
        ))}
      </div>
    </form>
  );
}

/**
 * Types the examples into the placeholder one letter at a time, as today's
 * home page does. Without examples, or with reduced motion, it does nothing.
 */
function useTypedExample(
  examples: readonly string[] | undefined,
): string | undefined {
  const [text, setText] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (examples === undefined || examples.length === 0) {
      return undefined;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const still = setTimeout(() => {
        setText(examples[0]);
      }, 0);
      return () => {
        clearTimeout(still);
      };
    }
    const order = [...examples].sort(() => Math.random() - 0.5);
    let index = 0;
    let length = 0;
    let deleting = false;
    let handle: ReturnType<typeof setTimeout>;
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
    return () => {
      clearTimeout(handle);
    };
  }, [examples]);

  return text;
}
