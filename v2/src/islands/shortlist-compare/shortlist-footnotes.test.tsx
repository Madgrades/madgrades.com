// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/preact";
import { afterEach, describe, expect, it } from "vitest";
import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import {
  ShortlistFootnotes,
  shortlistFootnoteRefs,
  type ShortlistFootnoteLabels,
} from "./shortlist-footnotes.tsx";

const labels: ShortlistFootnoteLabels = {
  daggerAria: "View GPA calculation and sources for {course}",
  heading: "Sources & calculation",
  gpaHeading: "Weighted GPA ({scope})",
  reports: "Registrar grade reports for {course}",
  equationAria: "Weighted GPA: ({terms}) divided by {total} equals {gpa}",
};

function course(
  code: string,
  title: string,
  counts: Partial<Record<"A" | "AB" | "B" | "BC" | "C" | "D" | "F", number>>,
): ShortlistCourse {
  const full = { A: 0, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0, ...counts };
  const graded = Object.values(full).reduce((a, b) => a + b, 0);
  return {
    code,
    title,
    href: `/courses/${code}/x`,
    listings: [],
    grades: graded === 0 ? { kind: "none" } : { kind: "graded", counts: full },
    gpa: graded === 0 ? undefined : 3,
    gpaPlace: undefined,
    totalGraded: graded,
    range: graded === 0 ? undefined : "Fall 2021 to Spring 2026",
    offering: undefined,
    recentYears: [],
    gradedPerYear: 0,
    lastTaught: undefined,
    level: undefined,
  };
}

afterEach(cleanup);

describe("shortlistFootnoteRefs", () => {
  it("gives each graded course its own mark and an in-page footnote", () => {
    const refs = shortlistFootnoteRefs([
      course("gxsj", "Algorithms", { A: 2 }),
      course("none", "No grades", {}),
      course("gmup", "Linear Algebra", { B: 1 }),
    ]);
    expect(refs.get("gxsj")).toEqual({ href: "#sources-gxsj", mark: "†" });
    expect(refs.get("gmup")).toEqual({ href: "#sources-gmup", mark: "‡" });
    expect(refs.has("none")).toBe(false);
  });

  it("numbers the marks past two courses", () => {
    const refs = shortlistFootnoteRefs([
      course("a", "A", { A: 1 }),
      course("b", "B", { A: 1 }),
      course("c", "C", { A: 1 }),
    ]);
    expect([...refs.values()].map((r) => r.mark)).toEqual(["†1", "†2", "†3"]);
  });
});

describe("ShortlistFootnotes", () => {
  it("lists each GPA's footnote with its mark, name, calculation and reports", () => {
    const courses = [
      course("gxsj", "Algorithms", { A: 3, B: 1 }),
      course("gmup", "Linear Algebra", { AB: 2 }),
    ];
    const { container } = render(
      <ShortlistFootnotes
        courses={courses}
        refs={shortlistFootnoteRefs(courses)}
        labels={labels}
        locale="en"
      />,
    );
    const first = container.querySelector("#sources-gxsj");
    expect(first?.hasAttribute("data-footnote")).toBe(true);
    expect(first?.getAttribute("tabindex")).toBe("-1");
    expect(first?.querySelector("[data-footnote-mark]")?.textContent).toBe("†");
    expect(first?.textContent).toContain(
      "Weighted GPA (Algorithms, Fall 2021 to Spring 2026)",
    );
    // The same MathML equation as a page's "Sources & calculation".
    const math = first?.querySelector("math.math[display=block]");
    expect(math?.querySelector("mfrac")).not.toBeNull();
    expect(math?.querySelector(".math-result")?.textContent).toBe("3.75");
    expect(math?.getAttribute("aria-label")).toBe(
      "Weighted GPA: (3 × 4.0 + 0 × 3.5 + 1 × 3.0 + 0 × 2.5 + 0 × 2.0 + 0 × 1.0 + 0 × 0) divided by 4 equals 3.75",
    );
    expect(
      screen
        .getByRole("link", { name: "Registrar grade reports for Algorithms" })
        .getAttribute("href"),
    ).toBe("/courses/gxsj/x?range=all#sources");
    expect(
      container.querySelector("#sources-gmup [data-footnote-mark]")
        ?.textContent,
    ).toBe("‡");
  });

  it("renders nothing when no course has a GPA", () => {
    const courses = [course("none", "No grades", {})];
    const { container } = render(
      <ShortlistFootnotes
        courses={courses}
        refs={shortlistFootnoteRefs(courses)}
        labels={labels}
        locale="en"
      />,
    );
    expect(container.innerHTML).toBe("");
  });
});
