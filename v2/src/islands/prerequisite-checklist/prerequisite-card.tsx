import { miniGradeChart } from "../../domain/grades/mini-grade-chart.ts";
import type { CardData } from "./checklist-props.ts";
import { MiniGradeChart } from "./mini-grade-chart.tsx";

/** The card's code: the subject in red, the number in ink. */
function Code({ listing }: { readonly listing: string }) {
  const space = listing.lastIndexOf(" ");
  return (
    <span className="pq-code">
      <span className="pq-subject">{listing.slice(0, space)}</span>{" "}
      {listing.slice(space + 1)}
    </span>
  );
}

export interface PrerequisiteCardProps {
  readonly card: CardData;
  /** Set when the card can be ticked. */
  readonly tick:
    | {
        readonly checked: boolean;
        readonly onToggle: () => void;
        readonly takenLabel: string;
        /** The checkbox's name, such as "Taken: COMP SCI 300". */
        readonly checkLabel: string;
      }
    | undefined;
  /** A chip beside the code, such as "Can be taken at the same time". */
  readonly chip?: string | undefined;
  /**
   * A line at the card's foot saying where the course stands, in words and
   * colour: met, partly met, or what it still needs.
   */
  readonly status?:
    | { readonly state: "met" | "partial" | "open"; readonly text: string }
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
  chip,
  status,
  note,
}: PrerequisiteCardProps) {
  const checked = tick?.checked === true;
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
        <label className="pq-check">
          <input
            type="checkbox"
            aria-label={tick.checkLabel}
            checked={checked}
            onChange={tick.onToggle}
          />
        </label>
      )}
      <span className="pq-text">
        <span className="pq-top">
          {code}
          {checked ? (
            <span className="card-badge">{tick.takenLabel}</span>
          ) : chip === undefined ? null : (
            <span className="card-badge is-quiet">{chip}</span>
          )}
        </span>
        {card.title === undefined ? null : (
          <span className="pq-title">{card.title}</span>
        )}
        {note === undefined ? null : <span className="pq-note">{note}</span>}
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
          </span>
        )}
      </span>
      {miniGradeChart(card.grades) === undefined ? (
        <span className="pq-no-grades">{card.barsLabel}</span>
      ) : (
        <MiniGradeChart grades={card.grades} label={card.barsLabel} />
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
  readonly tick:
    | {
        readonly checked: boolean;
        readonly onToggle: () => void;
        readonly takenLabel: string;
      }
    | undefined;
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
      <span className="pq-check">
        <input
          type="checkbox"
          aria-label={label}
          checked={checked}
          onChange={tick.onToggle}
        />
      </span>
      {body}
    </label>
  );
}
