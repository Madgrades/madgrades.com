import type { RequirementGroup } from "./major.ts";
import { cleaned } from "./guide-text.ts";
import type {
  OutlineEntry,
  RequirementStatement,
} from "./requirement-outline.ts";
import { hasRows } from "./requirement-rows.ts";
import { sectionName } from "./section-name.ts";

/** A course, or courses taken together: `E M A 201 & E M A 202`. */
const courses =
  /^\p{Lu}[\p{Lu}&/ -]* \d{3}\b(?: & \p{Lu}[\p{Lu}&/ -]* \d{3}\b)*/u;

/** `Complete 3 credits`, which a row's own name can stand before. */
const asks = /^(?:complete|select|choose|take|courses to)\b/i;

const nameOf = (text: string) =>
  cleaned(text).replace(/\s*:$/, "").toLowerCase();

/**
 * Whether a label is a footnote: the courses or the names of other rows that
 * carry its mark in the Guide, a colon, and its words. "Ethnic Studies:
 * Complete 3 credits" names no other row, so it is a row itself, and so it is
 * where a heading has the same name; only a sentence can't be its name.
 */
function isFootnote(
  group: RequirementGroup,
  names: readonly string[],
): boolean {
  if (
    hasRows(group) ||
    group.rule.kind !== "unstated" ||
    group.credits !== undefined
  ) {
    return false;
  }
  let rest = cleaned(group.label);
  const marked: ("course" | "name")[] = [];
  for (;;) {
    const lower = rest.toLowerCase();
    const name = names.find(
      (other) =>
        lower.startsWith(`${other}: `) || lower.startsWith(`${other}, `),
    );
    const found = name ?? courses.exec(rest)?.[0];
    if (found === undefined) {
      return false;
    }
    marked.push(name === undefined ? "course" : "name");
    rest = rest.slice(found.length);
    if (rest.startsWith(": ")) {
      const alone = marked.length === 1 && marked[0] === "name";
      return !(
        alone &&
        ((asks.test(rest.slice(2)) && !asks.test(found)) ||
          nameOf(group.section) === found)
      );
    }
    if (!rest.startsWith(", ")) {
      return false;
    }
    rest = rest.slice(2);
  }
}

/** Whether a group is only more bullets of the text above it. */
const goesOn = (group: RequirementGroup): boolean =>
  !hasRows(group) &&
  group.rule.kind === "unstated" &&
  group.credits === undefined &&
  group.label.startsWith("\u2022");

/** The groups apart from the footnotes among them, which are no rows. */
export function withoutFootnotes(groups: readonly RequirementGroup[]): {
  readonly rest: readonly RequirementGroup[];
  readonly footnotes: readonly RequirementGroup[];
} {
  // The longest first: "Electives in the Major" before "Electives".
  const names = [
    ...new Set(
      groups.flatMap(({ label, section }) => [
        nameOf(label),
        nameOf(section),
        // "ISSUE AREAS: Global" is one of the issue areas.
        nameOf(section.split(": ")[0] ?? ""),
      ]),
    ),
  ]
    .filter((name) => name !== "")
    .sort((a, b) => b.length - a.length);
  const rest: RequirementGroup[] = [];
  const footnotes: RequirementGroup[] = [];
  let above: RequirementGroup | undefined;
  for (const group of groups) {
    const note = footnotes.at(-1);
    if (isFootnote(group, names)) {
      footnotes.push(group);
    } else if (
      note !== undefined &&
      note === above &&
      goesOn(group) &&
      group.section === note.section
    ) {
      above = { ...note, label: `${note.label}\n${group.label}` };
      footnotes[footnotes.length - 1] = above;
      continue;
    } else {
      rest.push(group);
    }
    above = group;
  }
  return { rest, footnotes };
}

/**
 * Puts each footnote back under its own heading, in the data's order there,
 * as a statement that asks for nothing. With no such section left, one under
 * a heading that only says these are the requirements stays in the section
 * above, or it would start a section.
 */
export function withFootnotes<
  Section extends {
    readonly raw: string;
    readonly path: boolean;
    readonly entries: readonly OutlineEntry[];
  },
>(
  sections: readonly Section[],
  footnotes: readonly RequirementGroup[],
): readonly Pick<Section, "raw" | "path" | "entries">[] {
  const out: Pick<Section, "raw" | "path" | "entries">[] = [...sections];
  for (const { number, section: raw, label } of footnotes) {
    const footnote: RequirementStatement = {
      kind: "statement",
      number,
      name: undefined,
      sentence: cleaned(label),
      credits: undefined,
      asks: false,
      offers: undefined,
      footnote: true,
    };
    const before = out.filter(
      ({ entries }) => (entries[0]?.number ?? 0) < number,
    );
    const next = out[before.length];
    const home =
      // The first group of its section comes before all the section kept.
      [before.at(-1), next].find((section) => section?.raw === raw) ??
      before.findLast((section) => section.raw === raw) ??
      (sectionName(raw) === undefined ? before.at(-1) : undefined);
    if (home === undefined) {
      out.splice(before.length, 0, { raw, path: false, entries: [footnote] });
      continue;
    }
    const at = home.entries.findLastIndex((entry) => entry.number < number) + 1;
    out[out.indexOf(home)] = {
      ...home,
      entries: [
        ...home.entries.slice(0, at),
        footnote,
        ...home.entries.slice(at),
      ],
    };
  }
  return out;
}
