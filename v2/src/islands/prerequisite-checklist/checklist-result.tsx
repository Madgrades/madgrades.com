import type { ComponentChildren } from "preact";
import {
  neededGroupKind,
  stillNeeded,
} from "../../domain/prerequisites/checklist.ts";
import {
  isLeaf,
  type Requirement,
} from "../../domain/prerequisites/requirement.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";
import type { ChecklistProps } from "./checklist-props.ts";
import { needsWords, type NeedsWords } from "./later-row.ts";
import type { TreeContext } from "./requirement-tree.tsx";

/** How a requirement's open groups read: codes for courses, labels for the rest. */
function optionLabel(node: Requirement, context: TreeContext): string {
  if (node.kind === "course") {
    return node.timing === "with"
      ? fillTemplate(context.labels.atSameTime, { name: node.listing })
      : node.listing;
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

/**
 * What the checks add up to, under the rows. Its first line sticks to the
 * bottom of the screen while the rows are on it, so a check is answered
 * where the student taps, and rests as the top of the box with the details.
 */
export function ChecklistResult({
  tree,
  context,
  words,
  notice,
  clear,
  onClear,
  excluded,
  keptOut,
  restricted,
  onSeeAbove,
}: {
  readonly tree: Requirement;
  readonly context: TreeContext & { ticks: ReadonlySet<string> };
  readonly words: NeedsWords;
  readonly notice: ComponentChildren;
  /** "Clear (2)", or undefined with none of this page's rows checked. */
  readonly clear: string | undefined;
  readonly onClear: () => void;
  /** Whether a checked course keeps the student out of this one. */
  readonly excluded: boolean;
  /** Whether the note above may keep out a standing that is checked. */
  readonly keptOut: boolean;
  /** Whether a note above says who can't take the course. */
  readonly restricted: boolean;
  /** Takes the student to the exclusions box, where the warning is. */
  readonly onSeeAbove: () => void;
}) {
  const { labels, ticks } = context;
  const { groups, otherWays, partWays } = stillNeeded(tree, ticks);
  const met = groups.length === 0;
  const shown = ticks.size > 0;
  const line = (() => {
    // Credit for an excluded course outweighs any requisites met. The
    // warning and its Uncheck buttons are in the box above; this points there.
    if (excluded) {
      return (
        <>
          {labels.excludedAbove}{" "}
          <a
            href="#exclusions"
            onClick={(event) => {
              event.preventDefault();
              onSeeAbove();
            }}
          >
            {labels.excludedAboveLink}
          </a>
        </>
      );
    }
    if (met && keptOut) {
      return labels.standingKeptOut;
    }
    if (met) {
      return `${labels.met}${restricted ? ` ${labels.metRestricted}` : ""}`;
    }
    const counts = groups.some((group) => group.length > 1)
      ? labels.stillNeededEach
      : labels.stillNeeded;
    return (
      <>
        {counts[groups.length]}
        {/* The box below shows these; a screen reader hears them at once. */}
        <span className="visually-hidden">
          {" "}
          {groups.map((group) => needsWords([group], words)).join("; ")}
        </span>
      </>
    );
  })();
  const wayLabel = (way: Requirement) =>
    isLeaf(way)
      ? optionLabel(way, context)
      : needsWords(stillNeeded(way, ticks).groups, words);
  const allMet = met && !excluded && !keptOut;
  // The status is there, empty, before the first check: screen readers skip
  // a region that arrives with its text. All of it is below the rows, so a
  // check never moves them; Clear is here for the same reason.
  return (
    <>
      <div
        className={
          shown ? `pq-result-line${allMet ? " is-met" : ""}` : undefined
        }
        role="status"
        data-prereq-result
        data-js-only
      >
        {shown ? line : null}
      </div>
      {shown ? (
        <div
          className={`pq-result${allMet ? " is-met" : ""}`}
          data-prereq-result-details
          data-js-only
        >
          {met || excluded ? null : (
            <>
              <ul className="pq-needed">
                {groups.map((group, index) => (
                  <li
                    key={index}
                    className="pq-needed-group"
                    data-prereq-needed
                  >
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
                <p className="pq-other-ways pq-chips">
                  <span>{labels.otherWays}</span>
                  {otherWays.map((way, index) => (
                    <span key={index} className="card-badge is-quiet">
                      {wayLabel(way)}
                    </span>
                  ))}
                </p>
              )}
              {partWays.length === 0 ? null : (
                <p className="pq-hint" data-prereq-part-ways>
                  {labels.partWays}
                </p>
              )}
            </>
          )}
          <div className="pq-result-notice">
            {notice}
            {clear === undefined ? null : (
              <button
                type="button"
                className="button is-clear"
                onClick={onClear}
              >
                {clear}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
