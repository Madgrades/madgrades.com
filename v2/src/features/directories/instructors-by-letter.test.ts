import { describe, expect, it, vi } from "vitest";
import type { ListQuery } from "../../api/server/madgrades-api.ts";
import { instructorsByLetter } from "./instructors-by-letter.ts";

function numbered(letter: string, count: number): string[] {
  return Array.from(
    { length: count },
    (_, n) => `${letter} ${String(n).padStart(5, "0")}`,
  );
}

/** An API whose list by name is `names`. */
function listing(names: readonly string[]) {
  const before = (boundary: string) =>
    names.filter((name) => name < boundary).length;
  return {
    instructorNameRange: vi.fn((from: string, to: string) =>
      Promise.resolve({ start: before(from), end: before(to) }),
    ),
    listInstructors: vi.fn((query: ListQuery) =>
      Promise.resolve({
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
      }),
    ),
  };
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

  it("reads Z to the end of the list", async () => {
    const api = listing(["YAN LI", "ZACH LI", "ZOE LI"]);
    expect((await instructorsByLetter(api, "Z", 1, 25)).total).toBe(2);
  });

  it("lists nothing past the last page", async () => {
    const api = listing(["ZANE LI"]);
    expect(await instructorsByLetter(api, "Z", 9, 25)).toEqual({
      items: [],
      total: 1,
    });
    expect(api.listInstructors).not.toHaveBeenCalled();
  });
});
