import type { TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import { gpaGrades, type Grades } from "../../domain/grades/grades.ts";
import {
  coursePath,
  instructorPath,
  subjectPath,
} from "../../domain/url/entity-path.ts";
import { levelOf, mostCommonGrade } from "../../domain/course/course-cues.ts";
import {
  loadExamples,
  loadSubjectNames,
  type SubjectNames,
} from "./lazy-data.ts";
import {
  courseCode,
  courseSuggestionCount,
  entitySuggestionCount,
  moveActive,
  type Suggestions,
} from "./suggestions.ts";
import "./search-box.css";

/** The box's text, translated on the server so the island ships no catalog. */
export interface SearchBoxLabels {
  readonly label: string;
  readonly placeholder: string;
  readonly submit: string;
  /** The ✕ that empties the box. */
  readonly clear: string;
  /** "{level}-level", with the level filled in by the island. */
  readonly level: string;
  /** The suggestion groups' headings. */
  readonly courses: string;
  readonly subjects: string;
  readonly instructors: string;
  readonly noResults: string;
  readonly noResultsHint: string;
  readonly unavailable: string;
}

export interface SearchBoxProps {
  readonly variant: "header" | "hero";
  /**
   * Where the subject abbreviations for the suggestions' course codes are,
   * loaded when the box is first used so pages don't carry them.
   */
  readonly subjectNamesUrl: string;
  readonly labels: SearchBoxLabels;
  readonly initialQuery?: string;
  /** Focus the box when the page loads, as the home page's does. */
  readonly autoFocus?: boolean;
  /** Where the rotating examples typed into the hero's placeholder are. */
  readonly examplesUrl?: string;
  /** Kept on the results page while picking a course to compare with. */
  readonly compareWith?: string;
  /** Other fields a new search keeps, such as the search page's filters. */
  readonly keep?: readonly (readonly [string, string])[];
  /** For tests and stories: the API to call instead of the real one. */
  readonly client?: BrowserApi;
}

const debounceMs = 200;

/**
 * The course search box: a plain GET form to /search that works without
 * JavaScript, plus suggestions as you type once hydrated.
 */
export function SearchBox(props: SearchBoxProps) {
  const { variant, labels } = props;
  const id = useId();
  const [query, setQuery] = useState(props.initialQuery ?? "");
  const [suggestions, setSuggestions] = useState<Suggestions>({
    kind: "closed",
  });
  const [active, setActive] = useState(-1);
  const [subjects, setSubjects] = useState<SubjectNames>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(props.client);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const placeholder = useTypedExample(props.examplesUrl) ?? labels.placeholder;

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
      const client = clientRef.current;
      // Subjects and instructors are extras: while comparing, only a
      // course can be picked, and a failed lookup just leaves its group out.
      const extra = <T,>(
        find: (q: string, s: AbortSignal) => Promise<readonly T[]>,
      ): Promise<readonly T[]> =>
        props.compareWith === undefined
          ? find(trimmed, controller.signal).catch(() => [])
          : Promise.resolve([]);
      Promise.all([
        client.searchCourses(trimmed, controller.signal),
        extra((q, signal) => client.searchSubjects(q, signal)),
        extra((q, signal) => client.searchInstructors(q, signal)),
        loadSubjectNames(props.subjectNamesUrl),
      ]).then(
        ([courses, foundSubjects, instructors, names]) => {
          setSubjects(names);
          setSuggestions({
            kind: "ready",
            query: trimmed,
            courses,
            subjects: foundSubjects.slice(0, entitySuggestionCount),
            instructors: instructors.slice(0, entitySuggestionCount),
          });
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

  const hrefOf = (course: CourseSuggestion) =>
    props.compareWith === undefined
      ? coursePath(course)
      : `/courses/${props.compareWith}?compareWith=${course.code}`;
  const ready = suggestions.kind === "ready" ? suggestions : undefined;
  const subjectOptions: readonly Subject[] = ready?.subjects ?? [];
  const instructorOptions: readonly Instructor[] = ready?.instructors ?? [];
  const courses = (ready?.courses ?? []).slice(
    0,
    courseSuggestionCount(
      subjectOptions.length + instructorOptions.length,
      ready?.courses.length ?? 0,
    ),
  );
  // One list for the arrow keys, in the order the groups show.
  // Subjects and instructors first: at most 3 each, they stay in view,
  // and the courses follow.
  const hrefs = [
    ...subjectOptions.map((subject) => subjectPath(subject.code)),
    ...instructorOptions.map((instructor) => instructorPath(instructor)),
    ...courses.map((course) => hrefOf(course)),
  ];
  const courseStart = subjectOptions.length + instructorOptions.length;
  const empty = hrefs.length === 0;
  // Headings only once there is more than courses, so a course-only list
  // looks as it always has.
  const grouped = subjectOptions.length + instructorOptions.length > 0;
  const open = suggestions.kind === "ready" || suggestions.kind === "failed";
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${String(index)}`;

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive(moveActive(active, hrefs.length, event.key));
    } else if (event.key === "Escape") {
      setSuggestions({ kind: "closed" });
    } else if (event.key === "Enter" && active >= 0) {
      const href = hrefs[active];
      if (href !== undefined) {
        event.preventDefault();
        window.location.assign(href);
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
        onFocus={() => {
          // Fetched while the visitor types, so suggestions don't wait on it.
          void loadSubjectNames(props.subjectNamesUrl);
        }}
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
      {props.keep?.map(([name, value]) => (
        <input
          key={`${name}=${value}`}
          type="hidden"
          name={name}
          value={value}
        />
      ))}
      {query !== "" && (
        <button
          className="search-box-clear"
          type="button"
          aria-label={labels.clear}
          onClick={() => {
            setQuery("");
            setSuggestions({ kind: "closed" });
            inputRef.current?.focus();
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6 6 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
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
        {suggestions.kind === "ready" && empty && (
          <div className="search-box-message">
            <strong>{labels.noResults}</strong>
            <span>{labels.noResultsHint}</span>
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
              const at = index;
              return (
                <a
                  key={subject.code}
                  id={optionId(at)}
                  role="option"
                  aria-selected={at === active}
                  className="search-box-option"
                  href={subjectPath(subject.code)}
                >
                  <span className="search-box-title">{subject.name}</span>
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
              const at = subjectOptions.length + index;
              return (
                <a
                  key={instructor.id}
                  id={optionId(at)}
                  role="option"
                  aria-selected={at === active}
                  className="search-box-option"
                  href={instructorPath(instructor)}
                >
                  <span className="search-box-title">{instructor.name}</span>
                </a>
              );
            })}
          </div>
        )}
        {courses.length > 0 && (
          <div role="group" aria-labelledby={`${id}-courses`}>
            <div
              id={`${id}-courses`}
              className="search-box-group"
              role="presentation"
              hidden={grouped ? undefined : true}
            >
              {labels.courses}
            </div>
            {courses.map((course, index) => (
              <a
                key={course.id}
                id={optionId(courseStart + index)}
                role="option"
                aria-selected={courseStart + index === active}
                className="search-box-option search-box-option-course"
                href={hrefOf(course)}
              >
                <span className="search-box-option-main">
                  <span className="search-box-title">{course.title}</span>
                  <span className="search-box-meta">
                    <span className="search-box-code">
                      {courseCode(course, subjects)}
                    </span>
                    {(levelOf(course.number) ?? 0) > 0 && (
                      <span className="search-box-level">
                        {labels.level.replace(
                          "{level}",
                          String(levelOf(course.number)),
                        )}
                      </span>
                    )}
                    {course.lastTermLabel !== undefined && (
                      <span className="search-box-level">
                        {course.lastTermLabel}
                      </span>
                    )}
                  </span>
                </span>
                <SuggestionSpark grades={course.grades} />
              </a>
            ))}
          </div>
        )}
      </div>
    </form>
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

/** Seven-bar distribution thumbnail shown beside graded course suggestions. */
function SuggestionSpark(props: { readonly grades: Grades | undefined }) {
  const { grades } = props;
  if (grades?.kind !== "graded") {
    return null;
  }
  const width = 56;
  const height = 22;
  const slot = width / gpaGrades.length;
  const bar = 6;
  const top = mostCommonGrade(grades);
  const peak = Math.max(...gpaGrades.map((grade) => grades.counts[grade]));
  if (top === undefined || peak === 0) {
    return null;
  }
  return (
    <svg
      className="search-box-spark"
      width={width}
      height={height}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      aria-hidden="true"
    >
      <line
        className="search-box-spark-base"
        x1="0"
        x2={width}
        y1={height - 0.5}
        y2={height - 0.5}
      />
      {gpaGrades.map((grade, index) => {
        const count = grades.counts[grade];
        const h = count === 0 ? 0 : Math.max(1, (count / peak) * (height - 2));
        return (
          <rect
            key={grade}
            x={index * slot + (slot - bar) / 2}
            y={height - 1 - h}
            width={bar}
            height={h}
            rx="1"
            className={grade === top ? "top" : undefined}
          />
        );
      })}
    </svg>
  );
}
