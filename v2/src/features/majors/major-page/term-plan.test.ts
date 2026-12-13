import { describe, expect, it } from "vitest";
import type { CourseLink, GroupRule } from "../../../domain/program/major.ts";
import type {
  CourseEntry,
  GroupSection,
  OptionEntry,
} from "./major-sections.ts";
import { termPlan, type PlanTerm } from "./term-plan.ts";

const course = (listing: string): CourseEntry => ({
  listing,
  codes: [listing],
  title: listing,
  href: `/courses/${listing}`,
  grades: undefined,
  courseId: listing,
  taken: 0,
});

const option = (...listings: string[]): OptionEntry => ({
  courses: listings.map(course),
});

const group = (
  id: string,
  rule: GroupRule,
  lines: readonly (readonly OptionEntry[])[],
  pieced = false,
): GroupSection => ({
  id,
  heading: id,
  rule,
  lines,
  ranges: [],
  pieced,
  notes: [],
});

const required = (courseId: string, earlierId: string): CourseLink => ({
  courseId,
  earlierId,
  kind: "required",
});

/** Each term as its slots' names: a course's listing, or kind:group×count. */
const names = (plan: readonly PlanTerm[]) =>
  plan.map((term) =>
    term.slots.map((slot) =>
      slot.kind === "course"
        ? slot.course.listing
        : `${slot.kind}:${slot.groupId}${slot.count > 1 ? `×${String(slot.count)}` : ""}`,
    ),
  );

describe("termPlan", () => {
  it("puts each course after the courses it needs", () => {
    const plan = termPlan(
      [group("core", { kind: "all" }, [[option("A")], [option("B")]])],
      [required("B", "A")],
    );
    expect(names(plan)).toEqual([["A"], ["B"]]);
    expect(plan.map((term) => [term.year, term.season])).toEqual([
      [1, "fall"],
      [1, "spring"],
    ]);
  });

  it("gives a choice a place per course it asks for, said once a semester", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [[option("A")]]),
        group("pick", { kind: "courses", count: 2 }, [
          [option("X")],
          [option("Y")],
          [option("Z")],
        ]),
      ],
      [],
    );
    expect(names(plan)).toEqual([["A", "choice:pick×2"]]);
  });

  it("gives electives a 3-credit slot per 3 credits, after the rest", () => {
    const plan = termPlan(
      [
        group("electives", { kind: "credits", count: 7 }, [[option("E")]]),
        group("core", { kind: "all" }, [[option("A")], [option("B")]]),
      ],
      [],
    );
    expect(names(plan)).toEqual([
      ["A", "B", "elective:electives"],
      ["elective:electives", "elective:electives"],
    ]);
    const credits = plan
      .flatMap((term) => term.slots)
      .flatMap((slot) => (slot.kind === "elective" ? [slot.credits] : []));
    expect(credits).toEqual([3, 3, 1]);
  });

  it("says same-size electives in one semester once", () => {
    const plan = termPlan(
      [group("e", { kind: "credits", count: 9 }, [[option("E")]])],
      [],
    );
    expect(names(plan)).toEqual([["elective:e×3"]]);
  });

  it("holds a choice back until its first, most taken option can be taken", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [[option("A")]]),
        group("pick", { kind: "courses", count: 1 }, [
          [option("X")],
          [option("Y")],
        ]),
      ],
      [required("X", "A")],
    );
    expect(names(plan)).toEqual([["A"], ["choice:pick"]]);
  });

  it("puts courses that require each other side by side", () => {
    const plan = termPlan(
      [group("core", { kind: "all" }, [[option("P")], [option("Q")]])],
      [required("P", "Q"), required("Q", "P")],
    );
    expect(names(plan)).toEqual([["P", "Q"]]);
  });

  it("names a course two groups ask for once", () => {
    const plan = termPlan(
      [
        group("one", { kind: "all" }, [[option("A")], [option("B")]]),
        group("two", { kind: "all" }, [[option("A")]]),
      ],
      [],
    );
    expect(names(plan)).toEqual([["A", "B"]]);
  });

  it("makes a group joined from pieces one choice", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [[option("A")]]),
        group(
          "math",
          { kind: "all" },
          [[option("M")], [option("N", "O")]],
          true,
        ),
      ],
      [],
    );
    expect(names(plan)).toEqual([["A", "choice:math"]]);
  });

  it("fits many courses into four years, more than three a semester", () => {
    const many = Array.from({ length: 30 }, (_, index) => [
      option(`C${String(index)}`),
    ]);
    const plan = termPlan([group("core", { kind: "all" }, many)], []);
    expect(plan).toHaveLength(8);
    expect(plan[0]?.slots).toHaveLength(4);
  });

  it("runs a requisite chain past Year 4 rather than cramming it", () => {
    const chain = Array.from({ length: 10 }, (_, index) => `C${String(index)}`);
    const plan = termPlan(
      [
        group(
          "core",
          { kind: "all" },
          chain.map((listing) => [option(listing)]),
        ),
      ],
      chain
        .slice(1)
        .map((listing, index) => required(listing, `C${String(index)}`)),
    );
    expect(names(plan)).toEqual(chain.map((listing) => [listing]));
  });

  it("waits for any one of a course's one-of requisites", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [
          [option("A")],
          [option("B")],
          [option("C")],
        ]),
      ],
      [
        { courseId: "C", earlierId: "A", kind: "one-of" },
        { courseId: "C", earlierId: "B", kind: "one-of" },
        required("B", "A"),
      ],
    );
    expect(names(plan)).toEqual([["A"], ["B", "C"]]);
  });

  it("puts a course numbered 300 or above no earlier than Year 2", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [
          [option("MATH 221")],
          [option("MATH 421")],
        ]),
      ],
      [],
    );
    expect(names(plan)).toEqual([["MATH 221"], [], ["MATH 421"]]);
  });

  it("keeps two choices of one group apart", () => {
    const plan = termPlan(
      [
        group("core", { kind: "all" }, [
          [option("A"), option("B")],
          [option("C"), option("D")],
        ]),
      ],
      [],
    );
    expect(names(plan)).toEqual([["choice:core", "choice:core"]]);
  });

  it("is empty with fewer than two slots", () => {
    expect(
      termPlan([group("core", { kind: "all" }, [[option("A")]])], []),
    ).toEqual([]);
  });
});
