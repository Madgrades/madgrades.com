import { isMet, stillNeeded } from "./checklist.ts";
import {
  isLeaf,
  withTickKey,
  type Requirement,
  type RequirementLeaf,
} from "./requirement.ts";

/** A course whose credit keeps a student out of a later course. */
export interface LaterExclusion {
  readonly listing: string;
  /** What a tick on it is stored as. */
  readonly key: string;
}

/**
 * What a "Required for" row can say about a later course's requisites:
 * what else they need, when one line says that truthfully, or else the
 * Guide's words. The words are unset only when the API didn't send them.
 */
export type LaterRequirement =
  | { readonly kind: "words"; readonly text: string | undefined }
  | {
      readonly kind: "understood";
      readonly tree: Requirement;
      readonly exclusions: readonly LaterExclusion[];
      /** Whether other courses would do in the page's course's place. */
      readonly optional: boolean;
      /** When the page's course may be taken, if the same semester counts. */
      readonly sameTime: "may" | "only" | undefined;
    };

function leaves(node: Requirement): readonly RequirementLeaf[] {
  return isLeaf(node) ? [node] : node.parts.flatMap(leaves);
}

/** The keys that count as having the page's course, taken before or with. */
export function ownKeys(courseKey: string): readonly string[] {
  return [courseKey, withTickKey(courseKey)];
}

/**
 * Reads a later course's requirement for its row. It keeps the Guide's
 * words when the tree is missing a part, doesn't name the page's course
 * (its listing matched no course), or asks for a minimum grade, which a
 * check on a course doesn't say.
 */
export function laterRequirement(
  tree: Requirement | undefined,
  text: string | undefined,
  exclusions: readonly LaterExclusion[],
  courseKey: string,
): LaterRequirement {
  const own = new Set(ownKeys(courseKey));
  const all = tree === undefined ? [] : leaves(tree);
  const mentions = all.flatMap((leaf) =>
    leaf.kind === "course" && own.has(leaf.key) ? [leaf.timing] : [],
  );
  if (
    tree === undefined ||
    mentions.length === 0 ||
    all.some((leaf) => leaf.kind === "course" && leaf.minGrade !== undefined)
  ) {
    return { kind: "words", text };
  }
  const others = new Set(
    all.map((leaf) => leaf.key).filter((key) => !own.has(key)),
  );
  return {
    kind: "understood",
    tree,
    exclusions,
    optional: isMet(tree, others),
    sameTime: mentions.every((timing) => timing === "with")
      ? "only"
      : mentions.some((timing) => timing !== "before")
        ? "may"
        : undefined,
  };
}

/** The ways through a requirement a row doesn't name first. */
export type OtherWays =
  | { readonly kind: "none" }
  /** Each is enough with the page's course and what's checked. */
  | { readonly kind: "named"; readonly ways: readonly RequirementLeaf[] }
  | { readonly kind: "unnamed" };

/** Where a later course stands, with the page's course counted as taken. */
export type LaterStatus =
  /** The student has credit for courses that keep them out of it. */
  | { readonly kind: "excluded"; readonly listings: readonly string[] }
  | { readonly kind: "met" }
  | {
      /** "partial" once some of what it needs is checked. */
      readonly kind: "partial" | "open";
      /** Groups of options still needed; the student needs one of each. */
      readonly groups: readonly (readonly Requirement[])[];
      readonly otherWays: OtherWays;
    };

/** Other ways a row names; past these it only says there are some. */
const namedWays = 2;

function namesCourse(node: Requirement): boolean {
  return leaves(node).some((leaf) => leaf.kind === "course");
}

/**
 * Only a way through other courses is worth a mark: over a quarter of the
 * rows also take a standing or program, which says nothing about what to
 * take after the page's course.
 */
function otherWays(
  tree: Requirement,
  ways: readonly Requirement[],
  counted: ReadonlySet<string>,
): OtherWays {
  if (!ways.some(namesCourse)) {
    return { kind: "none" };
  }
  const alone = ways.filter(isLeaf);
  return alone.length === ways.length &&
    alone.length <= namedWays &&
    alone.every((way) => isMet(tree, new Set([...counted, way.key])))
    ? { kind: "named", ways: alone }
    : { kind: "unnamed" };
}

/**
 * A later course's status once the page's course counts as taken. With
 * nothing checked it's always open, so a row never changes colour before
 * the student has checked anything.
 */
export function laterStatus(
  requirement: Extract<LaterRequirement, { kind: "understood" }>,
  courseKey: string,
  ticks: ReadonlySet<string>,
): LaterStatus {
  const { tree } = requirement;
  const excluded = requirement.exclusions.filter(({ key }) => ticks.has(key));
  if (excluded.length > 0) {
    return {
      kind: "excluded",
      listings: excluded.map(({ listing }) => listing),
    };
  }
  const own = ownKeys(courseKey);
  const counted = new Set([...ticks, ...own]);
  if (ticks.size > 0 && isMet(tree, counted)) {
    return { kind: "met" };
  }
  const before = stillNeeded(tree, new Set(own)).groups;
  const now = stillNeeded(tree, counted);
  return {
    kind: now.groups.length < before.length ? "partial" : "open",
    groups: now.groups,
    otherWays: otherWays(tree, now.otherWays, counted),
  };
}
