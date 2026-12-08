import type { TargetedKeyboardEvent } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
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
  /** The first choice, which submits no value, such as "All instructors". */
  readonly all: SelectOption;
  readonly options: readonly SelectOption[];
  readonly selected: string;
  readonly noResults: string;
}

const nearest: ScrollIntoViewOptions = { block: "nearest" };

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
 * dropdowns were. Until it hydrates it is a native select, so the GET form
 * around it works without JavaScript; choosing submits that form.
 */
export function OptionSelect(props: OptionSelectProps) {
  const id = useId();
  const [enhanced, setEnhanced] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(props.selected);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const submitRef = useRef(false);

  useEffect(() => {
    setEnhanced(true);
  }, []);

  // Submitting needs the hidden field Preact just rendered.
  useEffect(() => {
    if (submitRef.current) {
      submitRef.current = false;
      rootRef.current?.closest("form")?.requestSubmit();
    }
  }, [chosen]);

  const all = [props.all, ...props.options];
  const current = all.find((o) => o.value === chosen) ?? props.all;
  const list = text === "" ? all : all.filter((o) => matches(o, text));

  // Keeps the highlighted option in view as the arrow keys move it.
  useEffect(() => {
    if (open) {
      listRef.current?.children.item(active)?.scrollIntoView(nearest);
    }
  }, [active, open]);

  if (!enhanced) {
    return (
      <div className="option-select" ref={rootRef}>
        <select
          className="field-input"
          name={props.name}
          aria-label={props.label}
        >
          {all.map((o) => (
            <option
              key={o.value}
              value={o.value}
              selected={o.value === props.selected}
            >
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  function openList() {
    setOpen(true);
    setText("");
    setActive(Math.max(0, all.indexOf(current)));
  }

  function choose(option: SelectOption) {
    setOpen(false);
    setText("");
    if (option.value !== chosen) {
      submitRef.current = true;
      setChosen(option.value);
    }
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLInputElement>) {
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
      setOpen(false);
      setText("");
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
          autoComplete="off"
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
          }}
        />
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
