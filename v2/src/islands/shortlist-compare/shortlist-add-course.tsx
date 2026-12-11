import type { TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";

export interface ShortlistAddCourseLabels {
  readonly addCourseLabel: string;
  readonly addCoursePlaceholder: string;
  readonly addCourseAdded: string;
  readonly addCourseNoResults: string;
  readonly addCourseUnavailable: string;
}

export interface ShortlistAddCourseProps {
  readonly existingCodes: readonly string[];
  readonly onAdd: (code: string) => void;
  readonly labels: ShortlistAddCourseLabels;
  readonly client?: BrowserApi | undefined;
}

type PickerState =
  | { readonly kind: "closed" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly courses: readonly CourseSuggestion[] }
  | { readonly kind: "failed" };

const debounceMs = 80;
const pickerLimit = 6;

function courseCodeLabel(course: CourseSuggestion): string {
  if (course.codes !== undefined && course.codes.length > 0) {
    return course.codes.join(", ");
  }
  return course.number;
}

/** Compact inline course search picker for adding courses right on /shortlist. */
export function ShortlistAddCourse({
  existingCodes,
  onAdd,
  labels,
  client,
}: ShortlistAddCourseProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<PickerState>({ kind: "closed" });
  const [active, setActive] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(client);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
    };
  }, []);

  const courses = state.kind === "ready" ? state.courses : [];
  const open = state.kind !== "closed";
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-opt-${String(index)}`;

  function search(text: string) {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    const trimmed = text.trim();
    if (trimmed === "") {
      setState({ kind: "closed" });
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
            setActive(-1);
          },
          () => {
            if (!controller.signal.aborted) {
              setState({ kind: "failed" });
            }
          },
        );
    }, debounceMs);
  }

  function pick(course: CourseSuggestion) {
    if (existingCodes.includes(course.code)) {
      return;
    }
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    onAdd(course.code);
    setQuery("");
    setState({ kind: "closed" });
    setActive(-1);
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && courses.length > 0) {
      event.preventDefault();
      setActive((current) => (current + 1 >= courses.length ? 0 : current + 1));
    } else if (event.key === "ArrowUp" && courses.length > 0) {
      event.preventDefault();
      setActive((current) => (current <= 0 ? courses.length - 1 : current - 1));
    } else if (event.key === "Escape") {
      setState({ kind: "closed" });
      setActive(-1);
    } else if (event.key === "Enter" && courses.length > 0) {
      event.preventDefault();
      const chosen =
        active >= 0
          ? courses[active]
          : courses.find((course) => !existingCodes.includes(course.code));
      if (chosen !== undefined) {
        pick(chosen);
      }
    }
  }

  return (
    <div
      ref={wrapRef}
      className="shortlist-add"
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && wrapRef.current?.contains(next) === true) {
          return;
        }
        setState({ kind: "closed" });
        setActive(-1);
      }}
    >
      <label className="visually-hidden" htmlFor={`${id}-input`}>
        {labels.addCourseLabel}
      </label>
      <div className="shortlist-add-field">
        <svg
          className="shortlist-add-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M12 5v14M5 12h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <input
          ref={inputRef}
          id={`${id}-input`}
          // type=search, so Chrome on Android offers no saved passwords,
          // addresses or cards here (#684). Preact types a search combobox
          // as having a list; it has none.
          type="search"
          list={undefined}
          className="shortlist-add-input"
          value={query}
          placeholder={labels.addCoursePlaceholder}
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          onInput={(event) => {
            const value = event.currentTarget.value;
            setQuery(value);
            search(value);
          }}
          onFocus={() => {
            if (state.kind === "closed" && query.trim() !== "") {
              search(query);
            }
          }}
          onKeyDown={onKeyDown}
        />
        {state.kind === "loading" && (
          <span className="spinner shortlist-add-spinner" aria-hidden="true" />
        )}
      </div>
      {open && (
        <div
          id={listId}
          className="shortlist-add-list"
          role="listbox"
          aria-label={labels.addCourseLabel}
          aria-busy={state.kind === "loading"}
        >
          {state.kind === "loading" && (
            <div className="shortlist-add-skel" aria-hidden="true">
              {[
                { title: "72%", code: "34%" },
                { title: "58%", code: "40%" },
                { title: "66%", code: "30%" },
              ].map((row, index) => (
                <div
                  key={index}
                  className="shortlist-add-option shortlist-add-skel-row"
                >
                  <span className="shortlist-add-option-main">
                    <span
                      className="picker-skel shortlist-add-skel-title"
                      style={{ width: row.title }}
                    />
                    <span
                      className="picker-skel shortlist-add-skel-code"
                      style={{ width: row.code }}
                    />
                  </span>
                </div>
              ))}
            </div>
          )}
          {state.kind === "failed" && (
            <p className="shortlist-add-message">
              {labels.addCourseUnavailable}
            </p>
          )}
          {state.kind === "ready" && courses.length === 0 && (
            <p className="shortlist-add-message">{labels.addCourseNoResults}</p>
          )}
          {courses.map((course, index) => {
            const alreadyAdded = existingCodes.includes(course.code);
            const codeText = courseCodeLabel(course);
            return (
              <button
                key={course.id}
                id={optionId(index)}
                type="button"
                role="option"
                aria-selected={index === active}
                aria-disabled={alreadyAdded}
                className={
                  alreadyAdded
                    ? "shortlist-add-option is-added"
                    : "shortlist-add-option"
                }
                onMouseDown={(event) => {
                  event.preventDefault();
                }}
                onClick={() => {
                  pick(course);
                }}
              >
                <span className="shortlist-add-option-main">
                  <span className="shortlist-add-option-title">
                    {course.title}
                  </span>
                  {codeText !== "" && (
                    <span className="shortlist-add-option-code course-code">
                      {codeText}
                    </span>
                  )}
                </span>
                {alreadyAdded && (
                  <span className="shortlist-add-badge">
                    {labels.addCourseAdded}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
