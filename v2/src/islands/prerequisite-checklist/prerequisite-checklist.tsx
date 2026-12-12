import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  readTicks,
  subscribeTicks,
  writeTicks,
} from "../../api/browser/prerequisite-ticks.ts";
import { previewCount } from "../../domain/paging/preview-count.ts";
import {
  isMet,
  neededGroupKind,
  stillNeeded,
} from "../../domain/prerequisites/checklist.ts";
import {
  isLeaf,
  type Requirement,
} from "../../domain/prerequisites/requirement.ts";
import { toggleTick } from "../../domain/prerequisites/ticks.ts";
import type { ChecklistProps, LaterData } from "./checklist-props.ts";
import { PrerequisiteCard } from "./prerequisite-card.tsx";
import { RequirementTree, type TreeContext } from "./requirement-tree.tsx";
import "./prerequisite-checklist.css";

/** Later courses shown before "Show all N". */
const laterPreview = 6;

/** How a requirement's open groups read: codes for courses, labels for the rest. */
function optionLabel(node: Requirement, context: TreeContext): string {
  if (node.kind === "course") {
    return node.listing;
  }
  if (node.kind === "condition") {
    return context.conditions[node.key]?.label ?? node.key;
  }
  return "";
}

/** The label above a still-needed group, such as "One of these MATH courses". */
function neededLabel(
  group: readonly Requirement[],
  labels: ChecklistProps["labels"],
): string {
  const kind = neededGroupKind(group);
  switch (kind.kind) {
    case "subject":
      return (
        labels.neededGroup.subject[kind.subject] ?? labels.neededGroup.courses
      );
    case "courses":
      return labels.neededGroup.courses;
    case "mixed":
      return labels.neededGroup.mixed;
    case "only-course":
      return labels.neededGroup.onlyCourse;
    case "only-other":
      return labels.neededGroup.onlyOther;
  }
}

function Result({
  tree,
  context,
  excluded,
  notice,
}: {
  readonly tree: Requirement;
  readonly context: TreeContext & { ticks: ReadonlySet<string> };
  readonly excluded: readonly string[];
  readonly notice: ComponentChildren;
}) {
  const { labels, ticks } = context;
  const { groups: needed, otherWays } = stillNeeded(tree, ticks);
  const met = needed.length === 0;
  const status = (() => {
    if (ticks.size === 0) {
      return <p className="pq-result-line">{labels.prompt}</p>;
    }
    if (met) {
      return <p className="pq-result-line">{labels.met}</p>;
    }
    return (
      <>
        <p className="pq-result-line">
          {needed.length === 1 ? labels.stillNeededOne : labels.stillNeededEach}
        </p>
        <ul className="pq-needed">
          {needed.map((group, index) => (
            <li key={index} className="pq-needed-group" data-prereq-needed>
              <span className="pq-needed-label">
                {neededLabel(group, labels)}
              </span>
              <span className="pq-chips">
                {group.map((option, optionIndex) => (
                  <span key={optionIndex} className="card-badge is-quiet">
                    {optionLabel(option, context)}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
        {otherWays.length === 0 ? null : (
          <p className="pq-result-line pq-chips is-other-ways">
            <span>{labels.otherWays}</span>
            {otherWays.map((way, index) => (
              <span key={index} className="card-badge is-quiet">
                {isLeaf(way) ? optionLabel(way, context) : labels.otherCourses}
              </span>
            ))}
          </p>
        )}
      </>
    );
  })();
  return (
    <div
      className={`pq-result${met && ticks.size > 0 ? " is-met" : ""}`}
      data-js-only
    >
      <div role="status" aria-live="polite" data-prereq-result>
        {status}
        {excluded.length === 0 ? null : (
          <p className="pq-result-line is-excluded">
            {labels.excluded.replace("{courses}", excluded.join(", "))}
          </p>
        )}
      </div>
      <div className="pq-result-notice">{notice}</div>
    </div>
  );
}

function Later({
  later,
  labels,
  ticks,
  ownMet,
  courseKey,
}: {
  readonly later: readonly LaterData[];
  readonly labels: ChecklistProps["labels"];
  readonly ticks: ReadonlySet<string> | undefined;
  readonly ownMet: boolean;
  readonly courseKey: string;
}) {
  const [expanded, setExpanded] = useState(false);
  // This course counts as taken once its own requirement is met or it was
  // ticked on another page; then a later course whose requirement those
  // ticks meet is marked.
  const counted =
    ticks === undefined
      ? undefined
      : ownMet || ticks.has(courseKey)
        ? new Set([...ticks, courseKey])
        : undefined;
  const metFlags = later.map(
    (item) =>
      counted !== undefined &&
      item.requirement !== undefined &&
      isMet(item.requirement, counted),
  );
  const metCount = metFlags.filter(Boolean).length;
  const preview = previewCount(later.length, laterPreview);
  const shown = expanded ? later : later.slice(0, preview);
  return (
    <section className="pq-section" data-prereq-later>
      <div className="pq-head">
        <h2>{labels.laterHeading}</h2>
        {later.length > 0 ? (
          <span className="pq-hint">{labels.laterCount}</span>
        ) : null}
      </div>
      {later.length > 0 && labels.gradeRange !== undefined ? (
        <p className="pq-hint pq-range">{labels.gradeRange}</p>
      ) : null}
      {later.length === 0 ? (
        <p className="pq-empty">{labels.laterNone}</p>
      ) : (
        <>
          {metCount > 0 ? (
            <p className="pq-later-met" data-js-only>
              {labels.laterMetCount[metCount] ?? ""}
            </p>
          ) : null}
          <div className="pq-grid is-later">
            {shown.map((item, index) => (
              <PrerequisiteCard
                key={item.card.listing}
                card={item.card}
                tick={undefined}
                chip={item.chip}
                metLabel={
                  metFlags[index] === true ? labels.requirementMet : undefined
                }
              />
            ))}
          </div>
          {!expanded && later.length > preview ? (
            <button
              type="button"
              className="button pq-more"
              data-js-only
              onClick={() => {
                setExpanded(true);
              }}
            >
              {labels.showAllLater}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

export interface PrerequisiteChecklistProps extends ChecklistProps {
  /** The notice shown under the result, from the page. */
  readonly notice?: ComponentChildren;
}

/**
 * The requirement as cards a student taps to mark what they've taken, the
 * live result, and the courses this one leads to. Ticks stay in this
 * browser (localStorage), shared by every prerequisites page and every tab.
 */
export function PrerequisiteChecklist(props: PrerequisiteChecklistProps) {
  const { labels, requirement } = props;
  // Stored ticks are read after the first render, so the server's HTML and
  // the first browser render agree.
  const [ticks, setTicks] = useState<ReadonlySet<string> | undefined>(
    undefined,
  );
  useEffect(() => {
    setTicks(readTicks());
    return subscribeTicks(setTicks);
  }, []);
  const current = ticks ?? new Set<string>();
  const context: TreeContext = {
    labels,
    cards: props.cards,
    conditions: props.conditions,
    ticks: requirement.kind === "understood" ? current : undefined,
    onToggle: (key) => {
      writeTicks(toggleTick(readTicks(), key));
    },
  };
  const ownMet =
    requirement.kind === "understood" && isMet(requirement.tree, current);
  const excluded = props.exclusions
    .filter((card) => current.has(card.key))
    .map((card) => card.listing);
  return (
    <div className="pq-checklist">
      <section className="pq-section" data-prereq-before>
        <div className="pq-head">
          <h2>{labels.beforeIt}</h2>
          {requirement.kind === "understood" ? (
            <>
              <span className="pq-hint" data-js-only>
                {labels.tapHint}
              </span>
              <button
                type="button"
                className="button is-clear"
                data-js-only
                onClick={() => {
                  writeTicks(new Set());
                }}
              >
                {labels.clear}
              </button>
            </>
          ) : null}
        </div>
        {requirement.kind === "understood" &&
        labels.gradeRange !== undefined ? (
          <p className="pq-hint pq-range">{labels.gradeRange}</p>
        ) : null}
        {requirement.kind === "understood" ? (
          <>
            <RequirementTree node={requirement.tree} context={context} />
            {props.exclusions.length > 0 ? (
              <div className="pq-exclusions">
                <span className="pq-hint">{props.exclusionsLabel}</span>
                <span className="pq-chips">
                  {props.exclusions.map((card) =>
                    card.href === undefined ? (
                      <span key={card.key} className="card-badge is-quiet">
                        {card.listing}
                      </span>
                    ) : (
                      <a
                        key={card.key}
                        className="card-badge is-quiet"
                        href={card.href}
                      >
                        {card.listing}
                      </a>
                    ),
                  )}
                </span>
              </div>
            ) : null}
            <Result
              tree={requirement.tree}
              context={{ ...context, ticks: current }}
              excluded={excluded}
              notice={props.notice}
            />
          </>
        ) : requirement.kind === "unclear" ? (
          <div className="pq-unclear">
            <p className="pq-unclear-line">{requirement.sentence}</p>
            <blockquote className="pq-quote">{requirement.quote}</blockquote>
            {requirement.named.length > 0 ? (
              <div className="pq-grid">
                {requirement.named.map((listing) => {
                  const card = props.cards[listing];
                  return card === undefined ? null : (
                    <PrerequisiteCard
                      key={listing}
                      card={card}
                      tick={undefined}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="pq-empty">{requirement.text}</p>
        )}
      </section>
      <Later
        later={props.later}
        labels={labels}
        ticks={ticks}
        ownMet={ownMet}
        courseKey={props.courseKey}
      />
    </div>
  );
}
