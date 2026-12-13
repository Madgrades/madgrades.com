import type { TargetedKeyboardEvent } from "preact";
import { CloseButton } from "../close-button/close-button.tsx";
import { fillTemplate } from "../../i18n/fill-template.ts";
import "../../ui/primitives/close-button/close-button.css";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import { closeOverlayAround } from "../../ui/primitives/overlay/overlay-history.ts";
import {
  createBrowserApi,
  type BrowserApi,
} from "../../api/browser/browser-api.ts";
import "./entity-select.css";

/** A chosen subject or instructor: its ID for the URL and its name. */
export interface EntityOption {
  readonly id: string;
  readonly label: string;
}

export interface EntitySelectLabels {
  readonly label: string;
  readonly placeholder: string;
  /** "Remove {name}", with the name filled in by the island. */
  readonly remove: string;
  readonly noResults: string;
  readonly unavailable: string;
  readonly startTyping: string;
}

export interface EntitySelectProps {
  readonly kind: "subject" | "instructor";
  /** The form field each chosen ID is submitted as, such as `subjects`. */
  readonly name: string;
  readonly selected: readonly EntityOption[];
  readonly labels: EntitySelectLabels;
  /** Submit the form when the choice changes, as explore's filters do. */
  readonly submitOnChange?: boolean;
  /** For tests and stories: the API to call instead of the real one. */
  readonly client?: BrowserApi;
}

type Options =
  | { readonly kind: "closed" }
  /** Open with nothing typed yet: says to start typing, as v1 did. */
  | { readonly kind: "hint" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly options: readonly EntityOption[] }
  | { readonly kind: "failed" };

/**
 * A multi-select that searches subjects or instructors as you type, like
 * today's filter dropdowns. Each choice is a hidden form field, so the
 * surrounding GET form puts it in the URL.
 */
export function EntitySelect(props: EntitySelectProps) {
  const { labels } = props;
  const id = useId();
  const [selected, setSelected] = useState<readonly EntityOption[]>(
    props.selected,
  );
  const [text, setText] = useState("");
  const [options, setOptions] = useState<Options>({ kind: "closed" });
  const [active, setActive] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const clientRef = useRef<BrowserApi | undefined>(props.client);
  const pendingSubmitRef = useRef(false);

  // Submitting needs the hidden fields Preact just rendered, so it waits for
  // the commit; it syncs with the form, outside Preact.
  useEffect(() => {
    if (pendingSubmitRef.current) {
      pendingSubmitRef.current = false;
      formRef.current?.closest("form")?.requestSubmit();
    }
  }, [selected]);

  // A form reset, such as the search form's Clear, empties the choice
  // without submitting; the form lives outside Preact.
  useEffect(() => {
    const form = formRef.current?.closest("form");
    if (form === null || form === undefined) {
      return undefined;
    }
    const clear = () => {
      setSelected([]);
      setText("");
      setOptions({ kind: "closed" });
    };
    form.addEventListener("reset", clear);
    return () => {
      form.removeEventListener("reset", clear);
    };
  }, []);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      requestRef.current?.abort();
    },
    [],
  );

  function search(value: string) {
    clearTimeout(timerRef.current);
    requestRef.current?.abort();
    if (value.trim() === "") {
      setOptions({ kind: "hint" });
      return;
    }
    setOptions({ kind: "loading" });
    timerRef.current = setTimeout(() => {
      const controller = new AbortController();
      requestRef.current = controller;
      clientRef.current ??= createBrowserApi();
      const found =
        props.kind === "subject"
          ? clientRef.current
              .searchSubjects(value, controller.signal)
              .then((list) => list.map((s) => ({ id: s.code, label: s.name })))
          : clientRef.current
              .searchInstructors(value, controller.signal)
              .then((list) => list.map((i) => ({ id: i.id, label: i.name })));
      found.then(
        (list) => {
          setOptions({ kind: "ready", options: list });
          setActive(0);
        },
        () => {
          if (!controller.signal.aborted) {
            setOptions({ kind: "failed" });
          }
        },
      );
    }, 200);
  }

  function change(next: readonly EntityOption[]) {
    setSelected(next);
    pendingSubmitRef.current = props.submitOnChange === true;
  }

  function choose(option: EntityOption) {
    if (!selected.some((s) => s.id === option.id)) {
      change([...selected, option]);
    }
    setText("");
    setOptions({ kind: "closed" });
  }

  const list = options.kind === "ready" ? options.options : [];
  const open = options.kind !== "closed";

  // Inside a phone filter sheet, keep the active picker and its inline list
  // scrolled into view above the on-screen keyboard.
  useEffect(() => {
    // eslint-disable-next-line lingui/no-unlocalized-strings
    const dialog = formRef.current?.closest("dialog");
    if (
      open &&
      dialog instanceof HTMLDialogElement &&
      dialog.open &&
      dialog.dataset.filterSheet !== undefined
    ) {
      formRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [open, list.length]);

  // Opened by focus (the keyboard) or a click anywhere in the box, which
  // the label passes to the input.
  function showHint() {
    if (text.trim() === "" && options.kind === "closed") {
      setOptions({ kind: "hint" });
    }
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    // Keys typed into an input method (such as pinyin) pick its candidates;
    // Safari sends the key that ends one as keyCode 229.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(active + 1, list.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(active - 1, 0));
    } else if (event.key === "Enter" && options.kind === "ready") {
      const option = list[active];
      if (option !== undefined) {
        event.preventDefault();
        choose(option);
      }
    } else if (event.key === "Escape") {
      // As in the search box: the first Escape closes the list, the next
      // clears the text, and then it closes the popup around the field.
      if (open) {
        event.preventDefault();
        clearTimeout(timerRef.current);
        requestRef.current?.abort();
        setOptions({ kind: "closed" });
      } else if (text !== "") {
        event.preventDefault();
        setText("");
        search("");
        setOptions({ kind: "closed" });
      } else if (closeOverlayAround(event.currentTarget)) {
        event.preventDefault();
      }
    } else if (
      event.key === "Backspace" &&
      text === "" &&
      selected.length > 0
    ) {
      change(selected.slice(0, -1));
    }
  }

  return (
    <div className="entity-select" ref={formRef}>
      {selected.map((option) => (
        <input
          key={option.id}
          type="hidden"
          name={props.name}
          value={option.id}
        />
      ))}
      {/* A label for the input, so a click anywhere in the box (the caret
          included) focuses it and opens the list. */}
      <label
        htmlFor={`${id}-input`}
        className={`entity-select-box${
          options.kind === "loading" ? " is-loading" : ""
        }`}
      >
        {selected.map((option) => (
          <span className="entity-select-chip" key={option.id}>
            {option.label}
            <CloseButton
              size="chip"
              label={fillTemplate(labels.remove, { name: option.label })}
              onClick={() => {
                change(selected.filter((s) => s.id !== option.id));
              }}
            />
          </span>
        ))}
        <input
          id={`${id}-input`}
          className="entity-select-input"
          // type=search, so Chrome on Android offers no saved passwords,
          // addresses or cards here (#684). Preact types a search combobox
          // as having a list; it has none.
          type="search"
          list={undefined}
          aria-label={labels.label}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={
            list[active] === undefined ? undefined : `${id}-${String(active)}`
          }
          placeholder={selected.length === 0 ? labels.placeholder : ""}
          value={text}
          autoComplete="off"
          onInput={(event) => {
            setText(event.currentTarget.value);
            search(event.currentTarget.value);
          }}
          onKeyDown={onKeyDown}
          onFocus={showHint}
          onClick={showHint}
          onBlur={() => {
            setOptions({ kind: "closed" });
          }}
        />
        {options.kind === "loading" ? (
          <span className="spinner entity-select-spinner" aria-hidden="true" />
        ) : (
          <svg
            className="entity-select-chevron"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </label>
      <ul
        className="entity-select-list"
        id={`${id}-list`}
        role="listbox"
        hidden={!open}
        aria-busy={options.kind === "loading"}
      >
        {options.kind === "hint" && (
          <li className="entity-select-message">{labels.startTyping}</li>
        )}
        {options.kind === "loading" &&
          ["68%", "52%", "60%"].map((width, index) => (
            <li
              key={index}
              className="entity-select-option entity-select-skel-row"
              aria-hidden="true"
            >
              <span
                className="picker-skel entity-select-skel-label"
                style={{ width }}
              />
            </li>
          ))}
        {options.kind === "failed" && (
          <li className="entity-select-message">{labels.unavailable}</li>
        )}
        {options.kind === "ready" && list.length === 0 && (
          <li className="entity-select-message">{labels.noResults}</li>
        )}
        {list.map((option, index) => (
          <li
            key={option.id}
            id={`${id}-${String(index)}`}
            role="option"
            aria-selected={index === active}
            className="entity-select-option"
            onMouseDown={(event) => {
              event.preventDefault();
              choose(option);
            }}
          >
            {option.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
