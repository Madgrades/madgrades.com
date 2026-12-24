import { Fragment } from "preact";
import { noGrades } from "../../domain/grades/grades.ts";
import { previewCount } from "../../domain/paging/preview-count.ts";
import { hasTick, isMet } from "../../domain/prerequisites/checklist.ts";
import {
  isLeaf,
  type Requirement,
  requirementKey,
  type RequirementLeaf,
} from "../../domain/prerequisites/requirement.ts";
import type {
  CardData,
  ChecklistLabels,
  ConditionData,
} from "./checklist-props.ts";
import { ConditionCard, PrerequisiteCard } from "./prerequisite-card.tsx";
import { MoreFold, Fold } from "./fold.tsx";
import { fillTemplate } from "../../i18n/fill-template.ts";

/** Cards a "Pick one" group shows before "Show N more". */
const groupPreview = 4;

export interface TreeContext {
  readonly labels: ChecklistLabels;
  readonly cards: Readonly<Record<string, CardData>>;
  readonly conditions: Readonly<Record<string, ConditionData>>;
  /** Unset when the cards can't be ticked. */
  readonly ticks: ReadonlySet<string> | undefined;
  readonly onToggle: (key: string) => void;
}

function tickFor(
  context: TreeContext,
  key: string,
  name: string,
  chip: string,
) {
  const ticks = context.ticks;
  return ticks === undefined
    ? undefined
    : {
        key,
        checked: ticks.has(key),
        onToggle: () => {
          context.onToggle(key);
        },
        takenLabel: chip,
        checkLabel: name,
      };
}

function Leaf({
  node,
  context,
}: {
  readonly node: RequirementLeaf;
  readonly context: TreeContext;
}) {
  const { labels } = context;
  if (node.kind === "condition") {
    const condition = context.conditions[node.key];
    return (
      <ConditionCard
        kind={condition?.kind ?? ""}
        label={condition?.label ?? node.key}
        confirm={labels.youConfirm}
        tick={tickFor(
          context,
          node.key,
          fillTemplate(labels.checkCondition, {
            name: condition?.label ?? node.key,
          }),
          labels.applies,
        )}
      />
    );
  }
  const card: CardData = context.cards[node.listing] ?? {
    key: node.key,
    listing: node.listing,
    title: undefined,
    href: undefined,
    grades: noGrades,
    barsLabel: labels.noGrades,
  };
  const notes = [
    node.minGrade === undefined ? undefined : labels.minGrades[node.minGrade],
    node.timing === "before-or-with" ? labels.sameTimeOk : undefined,
    node.timing === "with" ? labels.sameSemester : undefined,
  ].filter((note) => note !== undefined);
  return (
    <PrerequisiteCard
      card={{ ...card, key: node.key }}
      tick={tickFor(
        context,
        node.key,
        fillTemplate(
          node.timing === "with" ? labels.checkWith : labels.checkCourse,
          { name: node.listing },
        ),
        node.timing === "with" ? labels.planned : labels.taken,
      )}
      note={notes.length === 0 ? undefined : notes.join(" · ")}
    />
  );
}

function GroupHead({
  number,
  label,
  met,
  context,
}: {
  readonly number: number | undefined;
  readonly label: string;
  readonly met: boolean;
  readonly context: TreeContext;
}) {
  return (
    <div className="pq-group-head">
      {number === undefined ? null : (
        <span className="pq-number">{number}</span>
      )}
      <span className="pq-group-label">{label}</span>
      {met ? (
        <span className="card-badge is-ok">{context.labels.done}</span>
      ) : null}
    </div>
  );
}

function holdsCheck(parts: readonly Requirement[], context: TreeContext) {
  const { ticks } = context;
  return ticks !== undefined && parts.some((part) => hasTick(part, ticks));
}

/** A list of options as rows: the first few, then "Show N more". */
function Options({
  parts,
  context,
}: {
  readonly parts: readonly Requirement[];
  readonly context: TreeContext;
}) {
  const shown = previewCount(parts.length, groupPreview);
  const rest = parts.slice(shown);
  const rows = (from: readonly Requirement[]) => (
    <div className="pq-rows">
      {from.map((part, index) => (
        <Inner key={index} node={part} context={context} />
      ))}
    </div>
  );
  return (
    <>
      {rows(parts.slice(0, shown))}
      {rest.length === 0 ? null : (
        <MoreFold
          more={context.labels.showMore[rest.length] ?? ""}
          fewer={context.labels.showFewer}
          holdsCheck={holdsCheck(rest, context)}
        >
          {rows(rest)}
        </MoreFold>
      )}
    </>
  );
}

/**
 * What a box holds below its own level: a course or condition as a row,
 * and a group as one labelled row ("One of: MATH 211, 221 or 217") that
 * opens to its own rows, so nothing is joined by a bare "and" or "or" and
 * a box never holds another box.
 */
function Inner({
  node,
  context,
}: {
  readonly node: Requirement;
  readonly context: TreeContext;
}) {
  if (isLeaf(node)) {
    return <Leaf node={node} context={context} />;
  }
  const met = context.ticks !== undefined && isMet(node, context.ticks);
  const label = context.labels.groups[requirementKey(node)] ?? "";
  return (
    <Fold
      className={`pq-sub${met ? " is-met" : ""}`}
      holdsCheck={holdsCheck(node.parts, context)}
      summary={
        <summary data-prereq-sub>
          <span>{label}</span>
          {met ? (
            <span className="card-badge is-ok">{context.labels.done}</span>
          ) : null}
        </summary>
      }
    >
      <div className="pq-rows" role="group" aria-label={label}>
        {node.parts.map((part, index) => (
          <Inner key={index} node={part} context={context} />
        ))}
      </div>
    </Fold>
  );
}

/**
 * One thing a student must satisfy, as a box: "Required" around a single
 * course or condition, "One of these" around a choice, "All of these"
 * around a set.
 */
function Box({
  node,
  number,
  context,
}: {
  readonly node: Requirement;
  readonly number: number | undefined;
  readonly context: TreeContext;
}) {
  const { labels } = context;
  const met = context.ticks !== undefined && isMet(node, context.ticks);
  const label = isLeaf(node)
    ? labels.required
    : node.kind === "any"
      ? labels.oneOfThese
      : labels.allOfThese;
  return (
    <div
      className={`pq-group${met ? " is-met" : ""}`}
      role="group"
      aria-label={label}
      data-prereq-box
    >
      <GroupHead number={number} label={label} met={met} context={context} />
      {isLeaf(node) ? (
        <div className="pq-rows">
          <Leaf node={node} context={context} />
        </div>
      ) : (
        <Options parts={node.parts} context={context} />
      )}
    </div>
  );
}

/**
 * One way to meet a requirement as numbered boxes under "You need all of
 * these:", or a single box when it is one thing.
 */
function Boxes({
  node,
  context,
}: {
  readonly node: Requirement;
  readonly context: TreeContext;
}) {
  const parts = node.kind === "all" ? node.parts : [node];
  if (parts.length < 2) {
    return <Box node={node} number={undefined} context={context} />;
  }
  return (
    <div className="pq-boxes">
      <p className="pq-intro">{context.labels.needAll}</p>
      {parts.map((part, index) => (
        <Box key={index} node={part} number={index + 1} context={context} />
      ))}
    </div>
  );
}

/** The other ways, each a standing, program or single course, as one box. */
function OrInstead({
  parts,
  context,
}: {
  readonly parts: readonly RequirementLeaf[];
  readonly context: TreeContext;
}) {
  const met =
    context.ticks !== undefined &&
    parts.some((part) => context.ticks?.has(part.key) === true);
  return (
    <div
      className={`pq-group is-instead${met ? " is-met" : ""}`}
      role="group"
      aria-label={context.labels.otherWays}
      data-prereq-instead
    >
      <GroupHead
        number={undefined}
        label={context.labels.otherWays}
        met={met}
        context={context}
      />
      <div className="pq-rows">
        {parts.map((part, index) => (
          <Leaf key={index} node={part} context={context} />
        ))}
      </div>
    </div>
  );
}

/**
 * A plain "or" between two ways through courses, as a section break. It
 * stays in the text, so a screen reader hears that the ways are a choice.
 */
function OrDivider({ label }: { readonly label: string }) {
  return (
    <p className="pq-or">
      <span>{label}</span>
    </p>
  );
}

/**
 * A requirement drawn as boxes, each one thing to satisfy. When the Guide
 * joins ways with "or", the first way is the main content; other ways
 * through courses follow it after a plain "or" break, and ways that are one
 * thing (a standing, a program, a single course) gather in a small "Or
 * instead:" box. A deeper group shows inside its box as one labelled row
 * that opens, so at most one level nests.
 */
export function RequirementTree({
  node,
  context,
}: {
  readonly node: Requirement;
  readonly context: TreeContext;
}) {
  if (node.kind !== "any" || node.parts.every(isLeaf)) {
    return <Boxes node={node} context={context} />;
  }
  // The main way is the first one through courses; ways that are one thing
  // gather in "Or instead:", wherever the Guide lists them.
  const [first, ...paths] = node.parts.filter((part) => !isLeaf(part));
  const single = node.parts.filter(isLeaf);
  return (
    <div className="pq-ways">
      {first === undefined ? null : <Boxes node={first} context={context} />}
      {paths.map((path, index) => (
        <Fragment key={index}>
          <OrDivider label={context.labels.or} />
          <Boxes node={path} context={context} />
        </Fragment>
      ))}
      {single.length === 0 ? null : (
        <OrInstead parts={single} context={context} />
      )}
    </div>
  );
}
