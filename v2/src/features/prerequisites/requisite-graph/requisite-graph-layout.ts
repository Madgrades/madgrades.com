import {
  requisiteListings,
  type PrerequisitesView,
} from "../../../domain/prerequisites/prerequisites-view.ts";
import type { RequiredFor } from "../../../domain/prerequisites/required-for.ts";
import type { RequisiteChain } from "../requisite-chain.ts";

/** A box in the graph. */
export interface GraphNode {
  readonly id: string;
  /** Such as `COMP SCI 300`, or a subject such as `MATH`. */
  readonly label: string;
  /** A course's title, or a subject's count. */
  readonly detail: string;
  /** A course's page; unset for a course Madgrades doesn't know. */
  readonly href: string | undefined;
  readonly x: number;
  readonly y: number;
  /** As tall as its lines: a code, then up to two of title or count. */
  readonly height: number;
}

/** A line from a requisite to the course that names it. */
export interface GraphEdge {
  readonly from: GraphNode;
  readonly to: GraphNode;
}

/** Characters a line of a box's title holds at its font size. */
const lineLength = 27;

/**
 * A title on up to two lines, broken at words; what doesn't fit on the
 * second ends in an ellipsis, so text never leaves its box.
 */
export function titleLines(title: string): readonly string[] {
  const words = title.split(" ");
  let first = "";
  let index = 0;
  for (; index < words.length; index++) {
    const next =
      first === "" ? (words[index] ?? "") : `${first} ${words[index] ?? ""}`;
    if (next.length > lineLength && first !== "") {
      break;
    }
    first = next;
  }
  const rest = words.slice(index).join(" ");
  if (rest === "") {
    return [first];
  }
  // The second line ends in an ellipsis rather than leaving the box; the
  // node's <title> has the whole name.
  return [
    first,
    rest.length > lineLength
      ? `${rest.slice(0, lineLength - 1).trimEnd()}…`
      : rest,
  ];
}

/** The graph's four columns, left to right; empty ones are left out. */
export type GraphColumn = "theirs" | "requisites" | "course" | "requiredFor";

export interface GraphLayout {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  /** Each column shown, where it starts, for its heading. */
  readonly columns: readonly {
    readonly kind: GraphColumn;
    readonly x: number;
  }[];
  /** Boxes left out of each column past its limit, by column. */
  readonly hidden: readonly { readonly x: number; readonly count: number }[];
}

export const nodeWidth = 176;
const columnGap = 64;
const rowGap = 10;
/** Boxes a column shows; the rest are counted under it. */
export const columnLimit = 10;

/** The first baseline (the code) and the gap between lines, in px. */
export const firstBaseline = 18;
export const detailBaseline = 34;
export const lineGap = 13;
/** Space under the last line, as above the first. */
const bottomPad = 10;

/** A box's height for its detail: a code alone, or one or two more lines. */
export function nodeHeight(detail: string): number {
  const lines = detail === "" ? 0 : titleLines(detail).length;
  return lines === 0
    ? firstBaseline + bottomPad
    : detailBaseline + (lines - 1) * lineGap + bottomPad;
}

const columnX = (column: number) => column * (nodeWidth + columnGap);

interface Item {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly href: string | undefined;
}

/**
 * The graph around a course, as up to four columns left to right: its
 * requisites' requisites, its requisites, the course, and the subjects of
 * the courses that list it. Empty columns are left out, so the graph
 * starts at the content's left edge; each column is centred on the
 * tallest and cut at `columnLimit` boxes, each box as tall as its text.
 */
export function requisiteGraphLayout(
  view: PrerequisitesView,
  chain: RequisiteChain,
  later: RequiredFor<unknown>,
  course: { readonly label: string; readonly href: string },
  links: {
    readonly course: (code: string, title: string) => string;
    readonly subject: (subject: string) => string;
    readonly subjectDetail: (count: number) => string;
  },
): GraphLayout {
  const cardItem = (owner: PrerequisitesView, listing: string): Item => {
    const card = owner.cards.get(listing);
    const known = card?.course;
    return {
      id: known?.code ?? `listing:${listing}`,
      label: listing,
      detail: known?.title ?? "",
      href:
        known === undefined ? undefined : links.course(known.code, known.title),
    };
  };
  const first = requisiteListings(view).map((listing) =>
    cardItem(view, listing),
  );
  const firstIds = new Set(first.map((item) => item.id));
  const second: Item[] = [];
  const secondEdges: { from: string; to: string }[] = [];
  for (const item of first.slice(0, columnLimit)) {
    const own = chain.get(item.id);
    if (own === undefined) {
      continue;
    }
    for (const listing of requisiteListings(own)) {
      const named = cardItem(own, listing);
      if (named.id === view.course.code || firstIds.has(named.id)) {
        continue;
      }
      if (!second.some((other) => other.id === named.id)) {
        second.push(named);
      }
      secondEdges.push({ from: named.id, to: item.id });
    }
  }
  const subjects: Item[] = later.groups.map((group) => ({
    id: `subject:${group.subject}`,
    label: group.subject,
    detail: links.subjectDetail(group.courses.length),
    href: links.subject(group.subject),
  }));
  const center: Item = {
    id: view.course.code,
    label: course.label,
    detail: view.course.title,
    href: course.href,
  };
  const all: { kind: GraphColumn; items: readonly Item[] }[] = [
    { kind: "theirs", items: second },
    { kind: "requisites", items: first },
    { kind: "course", items: [center] },
    { kind: "requiredFor", items: subjects },
  ];
  const columns = all.filter((column) => column.items.length > 0);
  const columnHeight = (items: readonly Item[]) =>
    items
      .slice(0, columnLimit)
      .reduce((sum, item) => sum + nodeHeight(item.detail) + rowGap, -rowGap);
  const tallest = Math.max(
    ...columns.map((column) => columnHeight(column.items)),
  );
  const hidden: { x: number; count: number }[] = [];
  // Room under the tallest column for a "+N more" line, only when needed.
  const more = columns.some((column) => column.items.length > columnLimit)
    ? 24
    : 0;
  const placed = new Map<string, GraphNode>();
  const nodes: GraphNode[] = [];
  columns.forEach((column, index) => {
    const shown = column.items.slice(0, columnLimit);
    let y = (tallest - columnHeight(shown)) / 2;
    for (const item of shown) {
      const node: GraphNode = {
        ...item,
        x: columnX(index),
        y,
        height: nodeHeight(item.detail),
      };
      y += node.height + rowGap;
      placed.set(`${column.kind}:${item.id}`, node);
      nodes.push(node);
    }
    if (column.items.length > shown.length) {
      hidden.push({
        x: columnX(index),
        count: column.items.length - shown.length,
      });
    }
  });
  const edges: GraphEdge[] = [];
  const centerNode = placed.get(`course:${center.id}`);
  for (const edge of secondEdges) {
    const from = placed.get(`theirs:${edge.from}`);
    const to = placed.get(`requisites:${edge.to}`);
    if (from !== undefined && to !== undefined) {
      edges.push({ from, to });
    }
  }
  if (centerNode !== undefined) {
    for (const item of first) {
      const from = placed.get(`requisites:${item.id}`);
      if (from !== undefined) {
        edges.push({ from, to: centerNode });
      }
    }
    for (const item of subjects) {
      const to = placed.get(`requiredFor:${item.id}`);
      if (to !== undefined) {
        edges.push({ from: centerNode, to });
      }
    }
  }
  return {
    width: columnX(columns.length - 1) + nodeWidth,
    height: tallest + more,
    nodes,
    edges,
    columns: columns.map((column, index) => ({
      kind: column.kind,
      x: columnX(index),
    })),
    hidden,
  };
}
