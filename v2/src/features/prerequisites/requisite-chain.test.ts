import { describe, expect, it } from "vitest";
import { noGrades } from "../../domain/grades/grades.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import type {
  CourseCard,
  Requirement,
} from "../../domain/prerequisites/requirement.ts";
import {
  chainCodes,
  chainFolds,
  loadRequisiteChain,
  maxCourses,
} from "./requisite-chain.ts";

const leaf = (listing: string): Requirement => ({
  kind: "course",
  listing,
  key: listing,
  sameTimeOk: false,
  minGrade: undefined,
});

/** A course whose requisites name `needs` (listings `X <code>`), each with a page. */
function view(code: string, needs: readonly string[]): PrerequisitesView {
  const cards = new Map<string, CourseCard>(
    needs.map((need) => [
      `X ${need}`,
      {
        listing: `X ${need}`,
        course: { code: need, title: need },
        grades: noGrades,
        hasPage: true,
        key: need,
      },
    ]),
  );
  return {
    course: {
      id: code,
      code,
      number: "1",
      subjectCodes: [],
      title: code,
      graded: 0,
      averageGraded: 0,
      gpa: undefined,
    },
    codes: [`X ${code}`],
    key: code,
    text: "",
    requirement:
      needs.length === 0
        ? { kind: "none" }
        : {
            kind: "understood",
            tree: {
              kind: "all",
              parts: needs.map((need) => leaf(`X ${need}`)),
              sameTime: false,
            },
          },
    exclusions: [],
    cards,
    later: [],
    citation: undefined,
  };
}

describe("chainCodes", () => {
  it("names courses with a page once, skipping ones without", () => {
    const shown = view("c", ["a", "b", "a"]);
    const cards = new Map(shown.cards);
    const b = cards.get("X b");
    if (b !== undefined) {
      cards.set("X b", { ...b, hasPage: false });
    }
    expect(chainCodes({ ...shown, cards })).toEqual(["a"]);
  });
});

describe("loadRequisiteChain", () => {
  // root needs a and b; a needs c; c needs d (three levels down).
  const views: Record<string, PrerequisitesView> = {
    a: view("a", ["c"]),
    b: view("b", ["c"]),
    c: view("c", ["d"]),
    d: view("d", []),
  };

  it("reads two levels, each course once, a level at a time", async () => {
    const calls: string[] = [];
    const chain = await loadRequisiteChain(view("root", ["a", "b"]), (code) => {
      calls.push(code);
      return Promise.resolve(views[code]);
    });
    expect([...chain.keys()]).toEqual(["a", "b", "c"]);
    expect(calls).toEqual(["a", "b", "c"]);
  });

  it("stops at the course limit", async () => {
    const many = Array.from(
      { length: maxCourses + 5 },
      (_, i) => `n${String(i)}`,
    );
    let calls = 0;
    const chain = await loadRequisiteChain(view("root", many), (code) => {
      calls++;
      return Promise.resolve(view(code, []));
    });
    expect(calls).toBe(maxCourses);
    expect(chain.size).toBe(maxCourses);
  });

  it("leaves out a course whose page is gone", async () => {
    const chain = await loadRequisiteChain(
      view("root", ["a", "gone"]),
      (code) => Promise.resolve(code === "gone" ? undefined : views[code]),
    );
    expect(chain.has("gone")).toBe(false);
    expect(chain.has("a")).toBe(true);
  });
});

describe("chainFolds", () => {
  it("folds each course once, two levels deep, skipping ones with none", async () => {
    // root needs a and b; a and b both need c; c needs d; d needs nothing.
    const views: Record<string, PrerequisitesView> = {
      a: view("a", ["c"]),
      b: view("b", ["c", "d"]),
      c: view("c", ["d"]),
      d: view("d", []),
    };
    const root = view("root", ["a", "b"]);
    const chain = await loadRequisiteChain(root, (code) =>
      Promise.resolve(views[code]),
    );
    const folds = chainFolds(root, chain);
    const shape = (list: typeof folds): unknown =>
      list.map((fold) => [fold.listing, shape(fold.children)]);
    expect(shape(folds)).toEqual([
      ["X a", [["X c", []]]],
      ["X b", []],
    ]);
  });
});
