import { describe, expect, it } from "vitest";
import type { ListQuery } from "../../api/server/madgrades-api.ts";
import { instructorsByLetter } from "./instructors-by-letter.ts";
import { alphabet } from "./letter-index.ts";

/** An API whose list by name is `names`, recording each call. */
function listing(names: readonly string[]) {
  const calls: ListQuery[] = [];
  return {
    calls,
    listInstructors: (query: ListQuery) => {
      calls.push(query);
      return Promise.resolve({
        items: names
          .slice(query.offset, query.offset + query.pageSize)
          .map((name) => ({
            id: name,
            code: "aaaa",
            name,
            graded: 0,
            averageGraded: 0,
            gpa: undefined,
          })),
        total: names.length,
      });
    },
  };
}

function numbered(letter: string, count: number): string[] {
  return Array.from(
    { length: count },
    (_, n) => `${letter} ${String(n).padStart(5, "0")}`,
  );
}

describe("instructorsByLetter", () => {
  it("counts and pages a letter with thousands of names", async () => {
    const api = listing([
      ...numbered("I", 1_250),
      ...numbered("J", 3_402),
      ...numbered("K", 2_000),
    ]);
    const first = await instructorsByLetter(api, "J", 1, 25);
    expect(first.total).toBe(3_402);
    expect(first.items.map(({ name }) => name)).toEqual(
      numbered("J", 3_402).slice(0, 25),
    );
    const last = await instructorsByLetter(api, "J", 137, 25);
    expect(last.items.map(({ name }) => name)).toEqual(["J 03400", "J 03401"]);
  });

  it("finds every letter, wherever its names fall in the list", async () => {
    // Letters of 0 to 125 names, so some start or end exactly on a hundred.
    const names = ["", "-", ". SMITH"].concat(
      alphabet.flatMap((letter, index) => numbered(letter, index * 5)),
    );
    const api = listing(names);
    for (const [index, letter] of alphabet.entries()) {
      const { items, total } = await instructorsByLetter(api, letter, 1, 25);
      expect(total, letter).toBe(index * 5);
      expect(
        items.map(({ name }) => name),
        letter,
      ).toEqual(numbered(letter, index * 5).slice(0, 25));
    }
  });

  it("is empty past the last page and when there are no instructors", async () => {
    const past = await instructorsByLetter(listing(["ZANE LI"]), "Z", 9, 25);
    expect(past).toEqual({ items: [], total: 1 });
    const none = await instructorsByLetter(listing([]), "Z", 1, 25);
    expect(none).toEqual({ items: [], total: 0 });
  });

  it("takes few calls for a list of the real size", async () => {
    const api = listing(alphabet.flatMap((letter) => numbered(letter, 1_240)));
    await instructorsByLetter(api, "J", 1, 25);
    // The two searches share calls, which the API cache answers once.
    const distinct = new Set(api.calls.map((call) => JSON.stringify(call)));
    expect(distinct.size).toBeLessThanOrEqual(20);
  });
});
