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
      }
    | undefined;
  /** A chip beside the code, such as "Required". */
  readonly chip?: string | undefined;
  /** Marks the card green, with this line at its foot. */
  readonly metLabel?: string | undefined;
  readonly note?: string | undefined;
}

/**
 * A course as a card: its code, title and grade bars. A tickable card is a
 * label around a real checkbox named by its code; its code still links to
 * the course's page, as an instructor tile's name does.
 */
export function PrerequisiteCard({
  card,
  tick,
  chip,
  metLabel,
  note,
}: PrerequisiteCardProps) {
  const checked = tick?.checked === true;
  const code =
    card.href === undefined ? (
      <Code listing={card.listing} />
    ) : (
      <a className="pq-link" href={card.href}>
        <Code listing={card.listing} />
      </a>
    );
  const body = (
    <>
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
      {miniGradeChart(card.grades) === undefined ? (
        <span className="pq-no-grades">{card.barsLabel}</span>
      ) : (
        <MiniGradeChart grades={card.grades} label={card.barsLabel} />
      )}
      {metLabel === undefined ? null : (
        <span className="pq-met">{metLabel}</span>
      )}
    </>
  );
  if (tick === undefined) {
    return (
      <div
        className={`pq-card${checked ? " is-taken" : ""}${metLabel === undefined ? "" : " is-met"}`}
        data-prereq-card={card.listing}
      >
        {body}
      </div>
    );
  }
  return (
    <label
      className={`pq-card is-tickable${checked ? " is-taken" : ""}${metLabel === undefined ? "" : " is-met"}`}
      data-prereq-card={card.listing}
    >
      <input
        type="checkbox"
        className="visually-hidden"
        aria-label={card.listing}
        checked={checked}
        onChange={tick.onToggle}
      />
      {body}
    </label>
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
      <span className="pq-top">
        <span className="pq-kind">{kind}</span>
        {checked ? <span className="card-badge">{tick.takenLabel}</span> : null}
      </span>
      <span className="pq-condition">{label}</span>
      <span className="pq-note">{confirm}</span>
    </>
  );
  if (tick === undefined) {
    return <div className="pq-card is-condition">{body}</div>;
  }
  return (
    <label
      className={`pq-card is-condition is-tickable${checked ? " is-taken" : ""}`}
    >
      <input
        type="checkbox"
        className="visually-hidden"
        aria-label={label}
        checked={checked}
        onChange={tick.onToggle}
      />
      {body}
    </label>
  );
}
