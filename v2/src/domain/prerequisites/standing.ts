import type { Condition } from "./requirement.ts";
import { eitherKey } from "./ticks.ts";

/**
 * Undergraduate standings by rank, lowest first. "First-year" shares the
 * lowest rank but is no other name for "freshman": the Guide counts standing
 * in credits, so a first-year student with 24 of them is a sophomore.
 */
const undergraduate = [
  ["first-year", "freshman"],
  ["sophomore"],
  ["junior"],
  ["senior"],
] as const;

const standingKey = (levels: readonly string[]): string =>
  eitherKey(levels.map((level) => `standing:${level}`));

/** Standings after a first degree; the middle one is either of the others. */
const graduate = ["graduate", "graduate-professional", "professional"];

/** The Guide counts special students for sophomore standing, by name. */
const special = { level: "special-student", highestRank: 1 };

const rankOf = (level: string) =>
  undergraduate.findIndex((names) => names.some((name) => name === level));

const levelKey = (level: string) =>
  level.toLowerCase().replace(/[^a-z]+/g, "-");

/** Whether any of the standings is one after a first degree. */
export const namesGraduates = (levels: readonly string[]): boolean =>
  levels.some((level) => graduate.includes(levelKey(level)));

/**
 * The key of the standings the Guide's words keep out: those of "Not open to
 * graduate/professional students". A check on one of them, and on no other
 * standing, is a student the course may not be open to. "Graduate students"
 * holds both, since the box a graduate checks is mostly "graduate/professional
 * standing". Undefined when the words are about something else.
 */
export function keptOutKey(words: string): string | undefined {
  const who =
    /^not open to (graduate|graduate\/professional|special) students$/i
      .exec(words)?.[1]
      ?.toLowerCase();
  return who === undefined
    ? undefined
    : standingKey(who === "special" ? [special.level] : graduate);
}

/** Everyone a standing takes: without "only", also each higher standing. */
function takenBy(
  level: string,
  only: boolean,
  graduatesApart: boolean,
): readonly string[] {
  if (level === "graduate-professional") {
    return graduate;
  }
  const rank = rankOf(level);
  return only || rank < 0
    ? [level]
    : [
        ...undergraduate.slice(rank).flat(),
        ...(graduatesApart ? [] : graduate),
        ...(rank <= special.highestRank ? [special.level] : []),
      ];
}

/**
 * A standing as the Guide means it: "Sophomore standing" is a minimum and
 * "Sophomore standing only" is not. Its tick key names everyone it takes, so
 * a check on a higher standing also counts for a lower minimum
 * ({@link eitherKey}), and never the other way round.
 *
 * `graduatesApart` says that another way of the same requisites sets
 * graduates a condition of their own, as in "Junior standing or (graduate
 * standing and X)". Then the minimum is for undergraduates, and the standings
 * it takes are named: "Junior or senior standing".
 */
export function standingCondition(
  levels: readonly string[],
  only: boolean,
  graduatesApart = false,
): { condition: Condition; key: string } {
  const named = levels.map((level) => ({
    level,
    taken: takenBy(levelKey(level), only, graduatesApart),
  }));
  const key = standingKey(named.flatMap(({ taken }) => taken));
  // "Junior or senior standing" is junior or higher: senior adds nothing.
  const lowest = named.filter(
    ({ taken }) =>
      !named.some(
        (other) =>
          other.taken.length > taken.length &&
          taken.every((level) => other.taken.includes(level)),
      ),
  );
  const isMinimum =
    !only && lowest.some(({ taken }) => taken.includes("senior"));
  return {
    condition: {
      kind: "standing",
      levels: lowest.flatMap(({ level }) => {
        const rank = rankOf(levelKey(level));
        return isMinimum && graduatesApart && rank >= 0
          ? [level, ...undergraduate.slice(rank + 1).flat()]
          : [level];
      }),
      reach: only
        ? "only"
        : isMinimum && !graduatesApart
          ? "or-higher"
          : "as-named",
    },
    key,
  };
}
