import { describe, expect, it } from "vitest";
import { findNameRange } from "./name-range.ts";

/** A sorted list of names, counting its calls and how many rounds they took. */
function listing(names: readonly string[]) {
  const seen = { calls: [] as number[], rounds: 0 };
  let open = 0;
  return {
    seen,
    read: async (skip: number, pageSize: number) => {
      if (open === 0) seen.rounds++;
      open++;
      seen.calls.push(skip);
      await new Promise((resolve) => setTimeout(resolve, 1));
      open--;
      return { names: names.slice(skip, skip + pageSize), total: names.length };
    },
  };
}

function numbered(letter: string, count: number): string[] {
  return Array.from(
    { length: count },
    (_, n) => `${letter} ${String(n).padStart(5, "0")}`,
  );
}

const letters = Array.from({ length: 26 }, (_, n) =>
  String.fromCharCode(65 + n),
);
const after = (letter: string) => String.fromCharCode(letter.charCodeAt(0) + 1);

describe("findNameRange", () => {
  it.each([0, 1, 5, 37, 100, 250])(
    "finds every letter when the nth has n times %i names",
    async (each) => {
      const names = ["", "-", ". SMITH"].concat(
        letters.flatMap((letter, index) => numbered(letter, index * each)),
      );
      for (const [index, letter] of letters.entries()) {
        const { read } = listing(names);
        const { start, end } = await findNameRange(read, letter, after(letter));
        expect(names.slice(start, end)).toEqual(numbered(letter, index * each));
      }
    },
  );

  it("is empty for a list with no names", async () => {
    expect(await findNameRange(listing([]).read, "J", "K")).toEqual({
      start: 0,
      end: 0,
    });
  });

  it("takes 4 rounds and reads no page twice for a list of the real size", async () => {
    const { read, seen } = listing(
      letters.flatMap((letter) => numbered(letter, 1_240)),
    );
    await findNameRange(read, "J", "K");
    expect(seen.rounds).toBeLessThanOrEqual(4);
    expect(new Set(seen.calls).size).toBe(seen.calls.length);
    expect(seen.calls.length).toBeLessThanOrEqual(36);
  });
});
