import { Fragment, type ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  readTicks,
  subscribeTicks,
  writeTicks,
} from "../../api/browser/prerequisite-ticks.ts";
import { previewCount } from "../../domain/paging/preview-count.ts";
import {
  neededGroupKind,
  stillNeeded,
} from "../../domain/prerequisites/checklist.ts";
import {
  isLeaf,
  type Requirement,
} from "../../domain/prerequisites/requirement.ts";
import { toggleTick } from "../../domain/prerequisites/ticks.ts";
import { laterStatus, needsWords, type NeedsWords } from "./later-status.ts";
import type {
  ChecklistProps,
  LaterData,
  LaterGroupData,
} from "./checklist-props.ts";
import { PrerequisiteCard } from "./prerequisite-card.tsx";
import { RequirementTree, type TreeContext } from "./requirement-tree.tsx";
import "../../ui/primitives/segmented/segmented.css";
import "./prerequisite-checklist.css";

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
  notice,
  warning,
}: {
  readonly tree: Requirement;
  readonly context: TreeContext & { ticks: ReadonlySet<string> };
  readonly notice: ComponentChildren;
  /** Set when a checked course keeps the student out of this one. */
  readonly warning: string | undefined;
}) {
  const { labels, ticks } = context;
  const { groups: needed, otherWays } = stillNeeded(tree, ticks);
  const met = needed.length === 0;
  // Nothing to say until something is checked: the line above the first
  // checkbox already says what checking does.
  if (ticks.size === 0) {
    return null;
  }
  const status = (() => {
    // Credit for an excluded course outweighs any requisites met.
    if (warning !== undefined) {
      return <p className="pq-result-line is-warning">{warning}</p>;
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
      className={`pq-result${met && warning === undefined ? " is-met" : ""}`}
      data-js-only
    >
      <div role="status" aria-live="polite" data-prereq-result>
        {status}
      </div>
      <div className="pq-result-notice">{notice}</div>
    </div>
  );
}

/** Subjects "Required for" shows before "Show N more subjects". */
const subjectPreview = 6;
/** Courses each subject shows before "Show all N". */
const coursePreview = 3;

function LaterGroup({
  group,
  labels,
  status,
}: {
  readonly group: LaterGroupData;
  readonly labels: ChecklistProps["labels"];
  readonly status: (item: LaterData) => {
    state: "met" | "partial" | "open";
    text: string;
  };
}) {
  const [expanded, setExpanded] = useState(false);
  const preview = previewCount(group.courses.length, coursePreview);
  const shown = expanded ? group.courses : group.courses.slice(0, preview);
  return (
    <div className="pq-group is-subject" data-prereq-subject>
      <h3 className="pq-group-title">{group.heading}</h3>
      <div className="pq-rows">
        {shown.map((item) => (
          <PrerequisiteCard
            key={item.card.listing}
            card={item.card}
            tick={undefined}
            aside={item.sameTime ? labels.laterStatus.sameTime : undefined}
            status={status(item)}
          />
        ))}
      </div>
      {!expanded && group.courses.length > preview ? (
        <button
          type="button"
          className="button pq-more"
          onClick={() => {
            setExpanded(true);
          }}
        >
          {labels.showAllLater[group.courses.length] ?? ""}
        </button>
      ) : null}
    </div>
  );
}

function Later({
  later,
  labels,
  ticks,
  conditions,
  courseKey,
  hidden,
}: {
  readonly later: readonly LaterGroupData[];
  readonly labels: ChecklistProps["labels"];
  /** What's checked, empty before the page runs or under a warning. */
  readonly ticks: ReadonlySet<string>;
  readonly conditions: ChecklistProps["conditions"];
  readonly courseKey: string;
  readonly hidden: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const copy = labels.laterStatus;
  const words: NeedsWords = {
    locale: copy.locale,
    oneOf: copy.oneOf,
    others: copy.others,
    andMore: copy.andMore,
    condition: (node) =>
      node.kind === "condition"
        ? (conditions[node.key]?.label ?? node.key)
        : "",
  };
  // Each row is read as if this course were taken, as the line above them
  // says: "With COMP SCI 300 and the courses you checked".
  const status = (item: LaterData) => {
    const { state, groups } = laterStatus(item.requirement, courseKey, ticks);
    const needs = needsWords(groups, words);
    // A partly met row only counts what's left; the course's own page
    // names it.
    const text =
      state === "met"
        ? copy.met
        : state === "partial"
          ? (copy.partial[groups.length] ?? "")
          : needs === ""
            ? copy.none
            : copy.also.replace(
                // eslint-disable-next-line lingui/no-unlocalized-strings -- a placeholder, not copy
                "{needs}",
                needs,
              );
    return { state, text };
  };
  const metCount = later.flatMap((group) =>
    group.courses.filter((item) => status(item).state === "met"),
  ).length;
  const preview = previewCount(later.length, subjectPreview);
  const shown = expanded ? later : later.slice(0, preview);
  return (
    <section
      className="pq-section pq-panel"
      id="required-for"
      role="tabpanel"
      aria-labelledby="required-for-tab"
      hidden={hidden}
      data-prereq-later
    >
      <h2 className="pq-panel-heading">{labels.laterHeading}</h2>
      <p className="pq-hint">{labels.laterCount}</p>
      <>
        {metCount > 0 ? (
          <p className="pq-later-met" data-js-only>
            {labels.laterMetCount[metCount] ?? ""}
          </p>
        ) : null}
        <div className="pq-later-groups">
          {shown.map((group) => (
            <LaterGroup
              key={group.heading}
              group={group}
              labels={labels}
              status={status}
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
            {labels.moreSubjects[later.length - preview] ?? ""}
          </button>
        ) : null}
      </>
    </section>
  );
}

/**
 * The Guide's "Not open to students with credit for" line, apart from the
 * requisites: in UW's words, then plainly, with a warning once a student
 * has marked one of those courses as taken.
 */
function Exclusions({
  exclusions,
  label,
  gloss,
  warning,
}: {
  readonly exclusions: ChecklistProps["exclusions"];
  readonly label: string;
  readonly gloss: string;
  readonly warning: string | undefined;
}) {
  return (
    <div
      className={`pq-exclusions${warning === undefined ? "" : " is-warning"}`}
      data-prereq-exclusions
    >
      <p className="pq-exclusions-line">
        <span>{label}</span>{" "}
        {exclusions.map((card, index) => (
          <Fragment key={card.key}>
            {index > 0 ? ", " : null}
            {card.href === undefined ? (
              <strong>{card.listing}</strong>
            ) : (
              <a href={card.href}>{card.listing}</a>
            )}
          </Fragment>
        ))}
      </p>
      <p className="pq-hint">{gloss}</p>
      {warning === undefined ? null : (
        <p className="pq-exclusions-warning" role="status">
          {warning}
        </p>
      )}
    </div>
  );
}

type Tab = "requisites" | "required-for";
/** The side the page opens on. */
const firstTab = { kind: "requisites" } as const satisfies { kind: Tab };

/** The two directions as one switch, so it's always clear which list shows. */
function Switch({
  tab,
  labels,
  onChange,
}: {
  readonly tab: Tab;
  readonly labels: ChecklistProps["labels"];
  readonly onChange: (tab: Tab) => void;
}) {
  const sides: readonly { kind: Tab; label: string; id: string }[] = [
    { kind: "requisites", label: labels.requisitesTab, id: "requisites-tab" },
    {
      kind: "required-for",
      label: labels.requiredForTab,
      id: "required-for-tab",
    },
  ];
  // The tabs pattern: one Tab stop, and the arrow keys move between sides.
  const onKeyDown = (event: KeyboardEvent) => {
    // eslint-disable-next-line lingui/no-unlocalized-strings
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) {
      return;
    }
    event.preventDefault();
    const other = sides.find((side) => side.kind !== tab);
    if (other !== undefined) {
      onChange(other.kind);
      document.getElementById(other.id)?.focus();
    }
  };
  return (
    <div
      className="pq-switch segmented"
      role="tablist"
      data-segmented
      data-js-only
    >
      {sides.map((side) => (
        <button
          key={side.kind}
          type="button"
          role="tab"
          tabIndex={tab === side.kind ? 0 : -1}
          onKeyDown={onKeyDown}
          id={side.id}
          className="segment pq-switch-side"
          aria-selected={tab === side.kind}
          aria-controls={side.kind}
          data-prereq-tab={side.kind}
          onClick={() => {
            onChange(side.kind);
          }}
        >
          {side.label}
        </button>
      ))}
    </div>
  );
}

export interface PrerequisiteChecklistProps extends ChecklistProps {
  /** The notice shown under the result, from the page. */
  readonly notice?: ComponentChildren;
  /** The requisites' own requisites, drawn by the page. */
  readonly deeper?: ComponentChildren;
}

/** The tick keys of a requirement's checkboxes: its courses and conditions. */
function checkboxKeys(tree: Requirement): readonly string[] {
  return isLeaf(tree) ? [tree.key] : tree.parts.flatMap(checkboxKeys);
}

/** Writes a count into a label such as "Clear ({count})". */
function fillCount(template: string, count: string): string {
  // eslint-disable-next-line lingui/no-unlocalized-strings -- a placeholder, not copy
  return template.replace("{count}", count);
}

/**
 * A course's requisites as rows a student taps to mark what they've taken,
 * the live result, and the courses that list it as a requisite, behind one
 * two-way switch on phones and side by side on wide screens. Ticks stay in
 * this browser (localStorage), shared by every page and every tab.
 */

export function PrerequisiteChecklist(props: PrerequisiteChecklistProps) {
  const { labels, requirement } = props;
  // Stored ticks are read after the first render, so the server's HTML and
  // the first browser render agree.
  const [ticks, setTicks] = useState<ReadonlySet<string> | undefined>(
    undefined,
  );
  const [tab, setTab] = useState<Tab>(firstTab.kind);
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
  const excluded = props.exclusions
    .filter((card) => current.has(card.key))
    .map((card) => card.listing);
  // Ticks are shared by every page; Clear counts and removes only the
  // checkboxes this page draws (the requirement's courses and conditions,
  // and the exclusions), so its number matches what the student sees.
  // Cards and conditions also cover the later courses, which have no
  // checkbox here.
  const pageKeys = new Set([
    ...(requirement.kind === "understood"
      ? checkboxKeys(requirement.tree)
      : []),
    ...props.exclusions.map((card) => card.key),
  ]);
  const pageTicks = [...current].filter((key) => pageKeys.has(key)).length;
  const warning =
    excluded.length === 0
      ? undefined
      : labels.excluded.replace("{courses}", excluded.join(", "));
  return (
    <div className="pq-checklist">
      {props.exclusions.length > 0 ? (
        <Exclusions
          exclusions={props.exclusions}
          label={props.exclusionsLabel}
          gloss={labels.exclusionGloss}
          warning={warning}
        />
      ) : null}
      {props.later.length === 0 ? null : (
        <Switch tab={tab} labels={labels} onChange={setTab} />
      )}
      <div className="pq-panels">
        <section
          className="pq-section pq-panel"
          id="requisites"
          role="tabpanel"
          aria-labelledby="requisites-tab"
          hidden={props.later.length > 0 && tab !== "requisites"}
          data-prereq-before
        >
          <h2 className="pq-panel-heading">{labels.requisitesHeading}</h2>
          {requirement.kind === "understood" ? (
            <div className="pq-tickbar" data-js-only>
              <span className="pq-hint">{labels.checkHint}</span>
              {pageTicks > 0 ? (
                <button
                  type="button"
                  className="button is-clear"
                  onClick={() => {
                    writeTicks(
                      new Set(
                        [...readTicks()].filter((key) => !pageKeys.has(key)),
                      ),
                    );
                  }}
                >
                  {fillCount(
                    labels.clear,
                    new Intl.NumberFormat(props.locale).format(pageTicks),
                  )}
                </button>
              ) : null}
            </div>
          ) : null}
          {requirement.kind === "understood" ? (
            <>
              <RequirementTree node={requirement.tree} context={context} />
              <Result
                tree={requirement.tree}
                context={{ ...context, ticks: current }}
                notice={props.notice}
                warning={warning}
              />
            </>
          ) : requirement.kind === "unclear" ? (
            <div className="pq-unclear">
              <p className="pq-unclear-line">{requirement.sentence}</p>
              <blockquote className="pq-quote">{requirement.quote}</blockquote>
              {requirement.named.length > 0 ? (
                <div className="pq-rows">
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
          {props.deeper}
        </section>
        {props.later.length === 0 ? null : (
          <Later
            later={props.later}
            labels={labels}
            ticks={
              warning === undefined && ticks !== undefined ? ticks : new Set()
            }
            conditions={props.conditions}
            courseKey={props.courseKey}
            hidden={tab !== "required-for"}
          />
        )}
      </div>
    </div>
  );
}
