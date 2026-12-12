import type { ComponentChildren, TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import { closeOverlayAround } from "../../ui/primitives/overlay/overlay-history.ts";
import "../entity-select/entity-select.css";
import "./option-select.css";

/**
 * A choice: the value submitted, its name, a detail shown under the name
 * (such as the years an instructor taught), and a note at the right (a GPA).
 */
export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly detail?: string | undefined;
  readonly note?: string | undefined;
}

export interface OptionSelectProps {
  /** The form field the choice is submitted as; "" leaves it out. */
  readonly name: string;
  /** The field's accessible name, such as "Instructors". */
  readonly label: string;
  readonly noResults: string;
  /** Submit the enclosing form when a choice is picked. Defaults to true. */
  readonly autoSubmit?: boolean | undefined;
  /**
   * The native select (option-select-native.astro), rendered on the server.
   * It is the picker until the island hydrates and the island reads its
   * choices from it, so the page carries them once, not again as props.
   */
  readonly children: ComponentChildren;
}

/**
 * The choices in a native select: the first submits no value ("All"). The
 * chosen one is the one the server rendered as selected, not the select's
 * current value, which a browser may have restored from an earlier visit
 * and which would then name data the page doesn't show.
 */
export function readOptions(select: HTMLSelectElement): {
  readonly all: readonly SelectOption[];
  readonly selected: string;
} {
  const options = [...select.options];
  const all = options.map((o) => ({
    value: o.value,
    label: o.text,
    detail: o.dataset.detail,
    note: o.dataset.note,
  }));
  const rendered = options.find((o) => o.defaultSelected) ?? options[0];
  return { all, selected: rendered?.value ?? "" };
}

const nearest: ScrollIntoViewOptions = { block: "nearest" };

function isPhoneViewport(): boolean {
  return typeof window !== "undefined" && window.innerWidth < 768;
}

/** Whether `option` matches what was typed: every word, in any order. */
export function matches(option: SelectOption, text: string): boolean {
  const haystack = option.label.toLowerCase();
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "")
    .every((word) => haystack.includes(word));
}

/**
 * A single-choice picker you can type into to filter, as v1's searchable
 * dropdowns were. Until it hydrates it is the native select it is given, so
 * the GET form around it works without JavaScript; choosing submits that
 * form.
 */
export function OptionSelect(props: OptionSelectProps) {
  const id = useId();
  // Undefined until hydrated, when it is read from the native select.
  const [all, setAll] = useState<readonly SelectOption[] | undefined>();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState("");
  // On phones, keep the software keyboard closed on initial tap so the
  // options stay visible; a second tap on the open field enables typing.
  const [suppressKeyboard, setSuppressKeyboard] = useState(isPhoneViewport);
  // What the page was rendered for, which a form reset puts back.
  const renderedRef = useRef("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const submitRef = useRef(false);

  useEffect(() => {
    const select = rootRef.current?.querySelector("select");
    if (select !== null && select !== undefined) {
      const native = readOptions(select);
      renderedRef.current = native.selected;
      setChosen(native.selected);
      setAll(native.all);
    }
  }, []);

  // The form resets when a choice can't load (offline, or the page load
  // failed) and when the page is shown again from the back-forward cache,
  // so the picker names what the page shows. The form lives outside Preact.
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (form === null || form === undefined) {
      return undefined;
    }
    const revert = () => {
      submitRef.current = false;
      setChosen(renderedRef.current);
      setOpen(false);
      setText("");
      setSuppressKeyboard(isPhoneViewport());
    };
    form.addEventListener("reset", revert);
    return () => {
      form.removeEventListener("reset", revert);
    };
  }, []);

  // Submitting needs the hidden field Preact just rendered.
  useEffect(() => {
    if (submitRef.current) {
      submitRef.current = false;
      rootRef.current?.closest("form")?.requestSubmit();
    }
  }, [chosen]);

  const choices = all ?? [];
  const current = choices.find((o) => o.value === chosen) ?? choices[0];
  const list = text === "" ? choices : choices.filter((o) => matches(o, text));

  // Keeps the highlighted option in view as the arrow keys move it, and
  // brings the picker into view inside a scrollable phone filter sheet.
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line lingui/no-unlocalized-strings
      const dialog = rootRef.current?.closest("dialog");
      if (
        dialog instanceof HTMLDialogElement &&
        dialog.open &&
        dialog.dataset.filterSheet !== undefined
      ) {
        rootRef.current?.scrollIntoView(nearest);
      }
      listRef.current?.children.item(active)?.scrollIntoView(nearest);
    }
  }, [active, open]);

  if (current === undefined) {
    return (
      <div className="option-select" ref={rootRef}>
        {props.children}
      </div>
    );
  }

  const shown = current;
  function openList() {
    setOpen(true);
    setText("");
    setActive(Math.max(0, choices.indexOf(shown)));
  }

  function choose(option: SelectOption) {
    setOpen(false);
    setText("");
    setSuppressKeyboard(isPhoneViewport());
    if (option.value !== chosen) {
      if (props.autoSubmit !== false) {
        submitRef.current = true;
      }
      setChosen(option.value);
    }
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
    // Keys typed into an input method (such as pinyin) pick its candidates;
    // Safari sends the key that ends one as keyCode 229.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
      event.preventDefault();
      openList();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(active + 1, list.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(active - 1, 0));
    } else if (event.key === "Enter") {
      const option = list[active];
      if (option !== undefined) {
        event.preventDefault();
        choose(option);
      }
    } else if (event.key === "Escape") {
      // The first Escape closes the list; with it closed, the popup. Always
      // prevented, or the search field would clear the label it shows.
      event.preventDefault();
      if (open) {
        setOpen(false);
        setText("");
        setSuppressKeyboard(isPhoneViewport());
      } else {
        closeOverlayAround(event.currentTarget);
      }
    }
  }

  return (
    <div className="option-select entity-select" ref={rootRef}>
      {chosen !== "" && (
        <input type="hidden" name={props.name} value={chosen} />
      )}
      {/* A label, so a press on the arrow (drawn on the box, outside the
          field) opens the list, as in the entity select. */}
      <label htmlFor={`${id}-input`} className="entity-select-box">
        <input
          id={`${id}-input`}
          className="entity-select-input option-select-input"
          // type=search, so Chrome on Android offers no saved passwords,
          // addresses or cards here (#684). Preact types a search combobox
          // as having a list; it has none.
          type="search"
          list={undefined}
          aria-label={props.label}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={
            open && list[active] !== undefined
              ? `${id}-${String(active)}`
              : undefined
          }
          placeholder={current.label}
          value={open ? text : current.label}
          // What a form reset puts back, so it never blanks the field.
          defaultValue={current.label}
          autoComplete="off"
          inputMode={suppressKeyboard ? "none" : undefined}
          onPointerDown={() => {
            if (open && suppressKeyboard) {
              setSuppressKeyboard(false);
            }
          }}
          onFocus={openList}
          onClick={() => {
            if (!open) {
              openList();
            }
          }}
          onInput={(event) => {
            setOpen(true);
            setText(event.currentTarget.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            setOpen(false);
            setText("");
            setSuppressKeyboard(isPhoneViewport());
          }}
        />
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
      </label>
      <ul
        className="entity-select-list"
        id={`${id}-list`}
        role="listbox"
        ref={listRef}
        hidden={!open}
      >
        {list.length === 0 && (
          <li className="entity-select-message">{props.noResults}</li>
        )}
        {list.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-${String(index)}`}
            role="option"
            aria-selected={index === active}
            className={`entity-select-option option-select-option${
              option.value === chosen ? " is-chosen" : ""
            }`}
            onMouseDown={(event) => {
              event.preventDefault();
              choose(option);
            }}
          >
            <span className="option-select-name">
              {option.label}
              {option.detail !== undefined && (
                <span className="option-select-detail">{option.detail}</span>
              )}
            </span>
            {option.note !== undefined && (
              <span className="option-select-note">{option.note}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
