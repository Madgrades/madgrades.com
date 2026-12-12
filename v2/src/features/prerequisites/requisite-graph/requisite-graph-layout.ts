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

export interface GraphLayout {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  /** Boxes left out of each column past its limit, by column. */
  readonly hidden: readonly { readonly x: number; readonly count: number }[];
}

export const nodeWidth = 176;
export const nodeHeight = 58;
const columnGap = 64;
const rowGap = 10;
/** Boxes a column shows; the rest are counted under it. */
export const columnLimit = 10;

const columnX = (column: number) => column * (nodeWidth + columnGap);

interface Item {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly href: string | undefined;
}

/**
 * The graph around a course, as four columns left to right: its requisites'
 * requisites, its requisites, the course, and the subjects of the courses
 * that list it, each column centred and cut at `columnLimit` boxes.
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
  const columns = [second, first, [center], subjects];
  const rows = Math.max(
    1,
    ...columns.map((column) => Math.min(column.length, columnLimit)),
  );
  // Room under the tallest column for a "+N more" line.
  const height = rows * (nodeHeight + rowGap) - rowGap + 24;
  const placed = new Map<string, GraphNode>();
  const nodes: GraphNode[] = [];
  const hidden: { x: number; count: number }[] = [];
  columns.forEach((column, index) => {
    const shown = column.slice(0, columnLimit);
    const top = (rows - shown.length) * ((nodeHeight + rowGap) / 2);
    shown.forEach((item, row) => {
      const node: GraphNode = {
        ...item,
        x: columnX(index),
        y: top + row * (nodeHeight + rowGap),
      };
      placed.set(`${String(index)}:${item.id}`, node);
      nodes.push(node);
    });
    if (column.length > shown.length) {
      hidden.push({ x: columnX(index), count: column.length - shown.length });
    }
  });
  const edges: GraphEdge[] = [];
  const centerNode = placed.get(`2:${center.id}`);
  for (const edge of secondEdges) {
    const from = placed.get(`0:${edge.from}`);
    const to = placed.get(`1:${edge.to}`);
    if (from !== undefined && to !== undefined) {
      edges.push({ from, to });
    }
  }
  if (centerNode !== undefined) {
    for (const item of first) {
      const from = placed.get(`1:${item.id}`);
      if (from !== undefined) {
        edges.push({ from, to: centerNode });
      }
    }
    for (const item of subjects) {
      const to = placed.get(`3:${item.id}`);
      if (to !== undefined) {
        edges.push({ from: centerNode, to });
      }
    }
  }
  return {
    width: columnX(3) + nodeWidth,
    height,
    nodes,
    edges,
    hidden,
  };
}
