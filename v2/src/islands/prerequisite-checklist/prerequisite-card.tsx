import { sparkShape } from "../../ui/primitives/grade-spark/grade-spark-shape.ts";
import type { CardData } from "./checklist-props.ts";
import { GradeSpark } from "./grade-spark.tsx";

/** The card's code, all in the site's code red, as every course list. */
function Code({ listing }: { readonly listing: string }) {
  return <span className="pq-code">{listing}</span>;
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
  /**
   * A plain muted line by the status, such as "Can be taken at the same
   * time".
   */
  readonly aside?: string | undefined;
  /**
   * A plain line at the card's foot saying where the course stands: met
   * (with a check), partly met (with a half circle), or what it still
   * needs.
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
  aside,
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
          ) : null}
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
