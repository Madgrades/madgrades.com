import { Fragment } from "preact";
import { useState } from "preact/hooks";
import { noGrades } from "../../domain/grades/grades.ts";
import { previewCount } from "../../domain/paging/preview-count.ts";
import { isMet } from "../../domain/prerequisites/checklist.ts";
import {
  isLeaf,
  type Requirement,
  type RequirementGroup,
  type RequirementLeaf,
} from "../../domain/prerequisites/requirement.ts";
import type {
  CardData,
  ChecklistLabels,
  ConditionData,
} from "./checklist-props.ts";
import { ConditionCard, PrerequisiteCard } from "./prerequisite-card.tsx";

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

function tickFor(context: TreeContext, key: string) {
  const ticks = context.ticks;
  return ticks === undefined
    ? undefined
    : {
        checked: ticks.has(key),
        onToggle: () => {
          context.onToggle(key);
        },
        takenLabel: context.labels.taken,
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
        tick={tickFor(context, node.key)}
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
    node.sameTimeOk ? labels.sameTimeOk : undefined,
  ].filter((note) => note !== undefined);
  return (
    <PrerequisiteCard
      card={{ ...card, key: node.key }}
      tick={tickFor(context, node.key)}
      note={notes.length === 0 ? undefined : notes.join(" · ")}
    />
  );
}

function GroupHead({
  label,
  met,
  context,
}: {
  readonly label: string;
  readonly met: boolean;
  readonly context: TreeContext;
}) {
  return (
    <div className="pq-group-head">
      <span className="card-badge is-quiet">{label}</span>
      {met ? (
        <span className="card-badge is-ok">{context.labels.done}</span>
      ) : null}
    </div>
  );
}

/** A plain "Pick one" list: its first cards, then "Show N more". */
function PickOne({
  node,
  context,
}: {
  readonly node: RequirementGroup;
  readonly context: TreeContext;
}) {
  const [expanded, setExpanded] = useState(false);
  const hidden =
    node.parts.length - previewCount(node.parts.length, groupPreview);
  const shown =
    expanded || hidden === 0 ? node.parts : node.parts.slice(0, groupPreview);
  const met = context.ticks !== undefined && isMet(node, context.ticks);
  return (
    <div className={`pq-group${met ? " is-met" : ""}`}>
      <GroupHead label={context.labels.pickOne} met={met} context={context} />
      <div className="pq-grid">
        {shown.map((part, index) =>
          isLeaf(part) ? (
            <Leaf key={index} node={part} context={context} />
          ) : null,
        )}
      </div>
      {!expanded && hidden > 0 ? (
        <button
          type="button"
          className="button pq-more"
          onClick={() => {
            setExpanded(true);
          }}
        >
          {context.labels.showMore[hidden] ?? ""}
        </button>
      ) : null}
    </div>
  );
}

function Connector({ label }: { readonly label: string }) {
  return (
    <div className="pq-connector" aria-hidden="true">
      <span>{label}</span>
    </div>
  );
}

/**
 * A requirement drawn as cards: "Pick one" groups in a bordered box,
 * groups that are all needed stacked with "and", and options that are
 * themselves groups stacked with "or" in a "Pick one of these N ways" box.
 */
export function RequirementTree({
  node,
  context,
}: {
  readonly node: Requirement;
  readonly context: TreeContext;
}) {
  if (isLeaf(node)) {
    return (
      <div className="pq-grid">
        <Leaf node={node} context={context} />
      </div>
    );
  }
  const group = node;
  if (group.kind === "any" && group.parts.every(isLeaf)) {
    return <PickOne node={group} context={context} />;
  }
  const stack = (connector: string) =>
    group.parts.map((part, index) => (
      <Fragment key={index}>
        {index > 0 ? <Connector label={connector} /> : null}
        <RequirementTree node={part} context={context} />
      </Fragment>
    ));
  if (group.kind === "all") {
    return <div className="pq-stack">{stack(context.labels.and)}</div>;
  }
  const met = context.ticks !== undefined && isMet(group, context.ticks);
  return (
    <div className={`pq-group is-ways${met ? " is-met" : ""}`}>
      <GroupHead
        label={context.labels.pickWays[group.parts.length] ?? ""}
        met={met}
        context={context}
      />
      <div className="pq-stack">{stack(context.labels.or)}</div>
    </div>
  );
}
