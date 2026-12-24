import { Fragment } from "preact";
import { useId } from "preact/hooks";
import { sparkShape } from "../../ui/primitives/grade-spark/grade-spark-shape.ts";
import type { CardData } from "./checklist-props.ts";
import { GradeSpark } from "./grade-spark.tsx";

/**
 * The card's code, all in the site's code red, as every course list. A
 * cross-listed code, up to 57 letters, may wrap after each slash; `<wbr>`
 * leaves no hidden character in copied text.
 */
export function Code({ listing }: { readonly listing: string }) {
  return (
    <span className="pq-code">
      {listing.split(/(?<=\/)/).map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          {part}
        </Fragment>
      ))}
    </span>
  );
}

/** A row's checkbox, as the checklist hands it over. */
export interface Tick {
  /** What it is stored as, on the checkbox for a check made before the page runs. */
  readonly key: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
  readonly takenLabel: string;
  /** The checkbox's name, such as "I've taken COMP SCI 300". */
  readonly checkLabel: string;
}

/** A tick's checkbox attributes, on a course row and a condition row alike. */
function boxProps(tick: Tick) {
  return {
    // Without it, Back restores the box as it was left, and a course since
    // unchecked elsewhere would count as checked again.
    // eslint-disable-next-line lingui/no-unlocalized-strings
    autocomplete: "off",
    value: tick.key,
    "aria-label": tick.checkLabel,
    checked: tick.checked,
    onChange: tick.onToggle,
  } as const;
}

export interface PrerequisiteCardProps {
  readonly card: CardData;
  /** Set when the card can be ticked. */
  readonly tick: Tick | undefined;
  /** A plain muted line under the status, such as "MATH 340 is one option". */
  readonly aside?: string | undefined;
  /**
   * A plain line at the card's foot saying where the course stands: met
   * (with a check), partly met (with a half circle), or what it still
   * needs.
   */
  readonly status?:
    | {
        readonly state: "met" | "partial" | "open";
        readonly text: string;
        /** The Guide's words after it, in English on every page. */
        readonly quote?: string;
      }
    | undefined;
  readonly note?: string | undefined;
}

/**
 * A course as a compact row: a visible checkbox when it can be ticked, its
 * code and title, and its grade bars at the end. The checkbox and its
 * 44px label toggle; the rest of the row is the course's link, so a tap
 * there never ticks and a tick never navigates.
 */
export function PrerequisiteCard({
  card,
  tick,
  aside,
  status,
  note,
}: PrerequisiteCardProps) {
  const checked = tick?.checked === true;
  const noteId = useId();
  const code =
    card.href === undefined ? (
      <Code listing={card.listing} />
    ) : (
      <a className="pq-link is-row" href={card.href}>
        <Code listing={card.listing} />
      </a>
    );
  const body = (
    <>
      {tick === undefined ? null : (
        <label className="pq-check" data-js-only>
          <input
            type="checkbox"
            {...boxProps(tick)}
            aria-describedby={note === undefined ? undefined : noteId}
          />
        </label>
      )}
      <span className="pq-text">
        <span className="pq-top">
          {code}
          {checked ? (
            <span className="card-badge">{tick.takenLabel}</span>
          ) : null}
        </span>
        {card.title === undefined ? null : (
          <span className="pq-title">{card.title}</span>
        )}
        {note === undefined ? null : (
          <span className="pq-note" id={noteId}>
            {note}
          </span>
        )}
        {status === undefined || status.text === "" ? null : (
          <span className={`pq-status is-${status.state}`} data-prereq-status>
            {status.state === "met" ? <span aria-hidden="true">✓ </span> : null}
            {status.state === "partial" ? (
              // A half-filled circle; not every phone font has U+25D0.
              <svg
                className="pq-status-half"
                viewBox="0 0 10 10"
                aria-hidden="true"
                focusable="false"
              >
                <circle cx="5" cy="5" r="4.25" />
                <path d="M5 .75a4.25 4.25 0 0 1 0 8.5z" />
              </svg>
            ) : null}
            {status.text}
            {status.quote === undefined ? null : (
              <>
                {" "}
                <span lang="en">{status.quote}</span>
              </>
            )}
          </span>
        )}
        {aside === undefined ? null : (
          <span className="pq-status" data-prereq-aside>
            {aside}
          </span>
        )}
      </span>
      {sparkShape(card.grades) === undefined ? (
        <span className="pq-no-grades">{card.barsLabel}</span>
      ) : (
        <GradeSpark grades={card.grades} label={card.barsLabel} />
      )}
    </>
  );
  return (
    <div
      className={`pq-card${tick === undefined ? "" : " is-tickable"}${checked ? " is-taken" : ""}${status?.state === "met" ? " is-met" : ""}`}
      data-prereq-card={card.listing}
    >
      {body}
    </div>
  );
}

export interface ConditionCardProps {
  readonly kind: string;
  readonly label: string;
  readonly confirm: string;
  readonly tick: Tick | undefined;
}

/**
 * A part of a requirement that isn't a course, such as a class standing:
 * the student ticks it when it's true for them.
 */
export function ConditionCard({
  kind,
  label,
  confirm,
  tick,
}: ConditionCardProps) {
  const checked = tick?.checked === true;
  const body = (
    <>
      <span className="pq-text">
        <span className="pq-top">
          <span className="pq-kind">{kind}</span>
          {checked ? (
            <span className="card-badge">{tick.takenLabel}</span>
          ) : null}
        </span>
        <span className="pq-condition">{label}</span>
        <span className="pq-note">{confirm}</span>
      </span>
    </>
  );
  if (tick === undefined) {
    return <div className="pq-card is-condition">{body}</div>;
  }
  return (
    <label
      className={`pq-card is-condition is-tickable${checked ? " is-taken" : ""}`}
    >
      <span className="pq-check" data-js-only>
        <input type="checkbox" {...boxProps(tick)} />
      </span>
      {body}
    </label>
  );
}
