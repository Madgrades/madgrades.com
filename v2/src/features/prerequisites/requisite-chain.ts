import {
  requisiteListings,
  type PrerequisitesView,
} from "../../domain/prerequisites/prerequisites-view.ts";

/**
 * The requisites of a course's requisites, a few levels deep: each course
 * the chain reached, by its permanent code. A course the chain didn't reach
 * (past `maxDepth` or `maxCourses`, or with no page) isn't in it.
 */
export type RequisiteChain = ReadonlyMap<string, PrerequisitesView>;

/** Levels below the page's course: its requisites' requisites, and theirs. */
export const maxDepth = 2;

/**
 * Pages read for one chain at most, so a course whose requisites name
 * dozens of courses costs a bounded number of calls.
 */
export const maxCourses = 24;

/** The courses a view's requisites name that have a page, each once, in order. */
export function chainCodes(view: PrerequisitesView): readonly string[] {
  const codes = new Set<string>();
  for (const listing of requisiteListings(view)) {
    const card = view.cards.get(listing);
    if (card?.hasPage === true && card.course !== undefined) {
      codes.add(card.course.code);
    }
  }
  return [...codes];
}

/**
 * Reads the chain below `root` level by level, each level's pages in
 * parallel, each course once, until `maxDepth` levels or `maxCourses`
 * pages. A course whose page is gone is left out.
 */
export async function loadRequisiteChain(
  root: PrerequisitesView,
  load: (code: string) => Promise<PrerequisitesView | undefined>,
): Promise<RequisiteChain> {
  const chain = new Map<string, PrerequisitesView>();
  const seen = new Set<string>([root.course.code]);
  let level: readonly PrerequisitesView[] = [root];
  for (let depth = 1; depth <= maxDepth && level.length > 0; depth++) {
    const codes: string[] = [];
    for (const view of level) {
      for (const code of chainCodes(view)) {
        if (!seen.has(code) && seen.size - 1 < maxCourses) {
          seen.add(code);
          codes.push(code);
        }
      }
    }
    const views = await Promise.all(codes.map(load));
    const next: PrerequisitesView[] = [];
    views.forEach((view, index) => {
      const code = codes[index];
      if (view !== undefined && code !== undefined) {
        chain.set(code, view);
        next.push(view);
      }
    });
    level = next;
  }
  return chain;
}

/** A requisite whose own requisites the chain reached, with theirs. */
export interface ChainFold {
  /** As its parent's requisites name it, such as `COMP SCI 300`. */
  readonly listing: string;
  readonly view: PrerequisitesView;
  readonly children: readonly ChainFold[];
}

/**
 * The requisites below `root` that have requisites of their own, two levels
 * deep. A course gets one fold, the first time it's named, so a chain that
 * names a course from several places stays short.
 */
export function chainFolds(
  root: PrerequisitesView,
  chain: RequisiteChain,
): readonly ChainFold[] {
  const folded = new Set<string>([root.course.code]);
  const foldsOf = (parent: PrerequisitesView, depth: number): ChainFold[] =>
    requisiteListings(parent).flatMap((listing) => {
      const code = parent.cards.get(listing)?.course?.code;
      const view = code === undefined ? undefined : chain.get(code);
      if (
        code === undefined ||
        view === undefined ||
        folded.has(code) ||
        view.requirement.kind === "none"
      ) {
        return [];
      }
      folded.add(code);
      return [
        {
          listing,
          view,
          children: depth > 1 ? foldsOf(view, depth - 1) : [],
        },
      ];
    });
  return foldsOf(root, maxDepth);
}
