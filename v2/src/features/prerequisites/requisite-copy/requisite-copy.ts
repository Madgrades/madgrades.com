import {
  isLeaf,
  type Requirement,
  type RequirementLeaf,
} from "../../../domain/prerequisites/requirement.ts";
import { shortListings } from "../../../domain/prerequisites/short-listings.ts";
import { formatAndList, formatOrList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { conditionCopy } from "../prerequisites-page/checklist-props.ts";
import { requisiteCopyMessages as m } from "./requisite-copy.messages.ts";

/**
 * A condition's label in the middle of a sentence: its first letter in
 * lower case, unless the word is an initialism such as `QR`.
 */
export function inSentence(label: string): string {
  const second = label.charAt(1);
  return second !== "" && second === second.toLowerCase()
    ? label.charAt(0).toLowerCase() + label.slice(1)
    : label;
}

/** The options' words, with listings shortened as the Guide prints lists. */
function optionWords(options: readonly RequirementLeaf[]): string[] {
  const listings = shortListings(
    options.map((option) => (option.kind === "course" ? option.listing : "")),
  );
  return options.map((option, index) => {
    if (option.kind === "condition") {
      return inSentence(conditionCopy(option.condition).label);
    }
    const name = listings[index] ?? option.listing;
    return option.timing === "with" ? t(m.atSameTime, { name }) : name;
  });
}

/** How many courses list a course as a requisite, and in how many subjects. */
export function requiredForSentence(
  code: string,
  count: number,
  subjects: number,
): string {
  return count > 0
    ? t(m.requiredFor, { code, count, subjects })
    : t(m.requiredForNone, { code });
}

/**
 * "None" in the page's language when that is all the Guide prints for a
 * course's requisites; undefined for any other words, quoted as printed.
 */
export function noneWord(text: string): string | undefined {
  return text === "None" ? t(m.noneWord) : undefined;
}

/** Options a group's row names before it's only counted. */
const groupOptions = 4;

/**
 * A group's words as one row inside a requisites box, such as "One of:
 * MATH 211, 221 or 217" or "All of: ECON 101 and 102"; a long or mixed
 * group is named by what it holds, and the row opens to it.
 */
export function groupLabel(node: Requirement): string {
  if (isLeaf(node)) {
    return optionWords([node])[0] ?? "";
  }
  const leaves = node.parts.filter(isLeaf);
  const plain = leaves.length === node.parts.length;
  if (node.kind === "any") {
    return plain && leaves.length <= groupOptions
      ? t(m.groupOneOf, {
          options: formatOrList(optionWords(leaves)),
        })
      : plain
        ? t(m.groupOneOf, {
            options: formatOrList([
              ...optionWords(leaves.slice(0, groupOptions - 1)),
              t(m.others, { count: leaves.length - (groupOptions - 1) }),
            ]),
          })
        : t(m.groupSets, { count: node.parts.length });
  }
  return plain && leaves.length <= groupOptions
    ? t(m.groupAllOf, {
        items: formatAndList(optionWords(leaves)),
      })
    : t(m.groupAll, { count: node.parts.length });
}
