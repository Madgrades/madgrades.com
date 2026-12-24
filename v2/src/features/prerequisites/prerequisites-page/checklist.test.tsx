// @vitest-environment jsdom
// The checklist from the API's shape to the words on screen, so a mistake in
// the conversion, the copy or the island shows here.
import { act, cleanup, render, waitFor } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  readTicks,
  writeTicks,
} from "../../../api/browser/prerequisite-ticks.ts";
import type { PrerequisitesView } from "../../../domain/prerequisites/prerequisites-view.ts";
import { PrerequisiteChecklist } from "../../../islands/prerequisite-checklist/prerequisite-checklist.tsx";
import {
  and,
  concurrent,
  course,
  Coverage,
  keyFor,
  or,
  view,
  type LaterFixture,
  type Tree,
} from "../../../api/wire/prerequisites-view.fixtures.ts";
import { checklistProps } from "./checklist-props.ts";

const own = course("PSYCH 403");
const grad = {
  type: "standing",
  levels: ["graduate/professional"],
  ids: ["standing:grad"],
};
const page = (
  tree: Tree,
  later: readonly LaterFixture[] = [],
  exclusions: readonly string[] = [],
) => view(Coverage.FULL, "The Guide's words", tree, { later, exclusions });
const show = (shown: PrerequisitesView, ...ticks: string[]) => {
  writeTicks(new Set(ticks));
  return render(<PrerequisiteChecklist {...checklistProps(shown)} />).container;
};
const resultOf = (root: Element) =>
  root.querySelector("[data-prereq-result]")?.textContent;
const cardOf = (root: Element, listing: string) =>
  root.querySelector(`[data-prereq-later] [data-prereq-card="${listing}"]`);
const statusOf = (root: Element, listing: string) =>
  cardOf(root, listing)?.querySelector("[data-prereq-status]")?.textContent;
const roleOf = (root: Element, listing: string) =>
  cardOf(root, listing)?.querySelector("[data-prereq-aside]")?.textContent;
const buttonsOf = (root: Element) =>
  [...root.querySelectorAll("button, summary")].map((b) => b.textContent);

describe("the checklist from the API's shape", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    writeTicks(new Set());
  });

  it("draws each box, its notes and what's still needed", async () => {
    const root = show(
      page(
        or(
          and(
            or(course("A 1"), course("A 2")),
            or(
              { ...course("B 1"), min_grade: "C" },
              { ...course("B 2"), concurrent_ok: true },
            ),
          ),
          grad,
          { type: "consent", of: "instructor" },
        ),
      ),
      keyFor("A 1"),
    );
    await waitFor(() => {
      expect(resultOf(root)).toBe(
        "You still needOne of these B coursesB 1B 2Or instead:Graduate/\u200bprofessional standingConsent of instructor",
      );
    });
    expect(
      [...root.querySelectorAll("[data-prereq-box] .pq-group-label")].map(
        (label) => label.textContent,
      ),
    ).toEqual(["One of these", "One of these"]);
    expect(root.querySelectorAll("[data-prereq-instead] input")).toHaveLength(
      2,
    );
    expect(root.textContent).toContain("Grade of C or better");
    expect(root.textContent).toContain("Or take it at the same time");
    await act(() => {
      writeTicks(new Set([keyFor("Z 9")]));
    });
    expect(resultOf(root)).toContain("You still need one from each group:");
  });

  it("doesn't count one course's consent for another", async () => {
    const consent = { type: "consent", of: "instructor" };
    const root = show(page(consent), "consent:instructor@other");
    await waitFor(() => {
      expect(resultOf(root)).toContain("You still need");
    });
    expect(root.querySelector("input")?.checked).toBe(false);
  });

  it("clears only this page's checks", async () => {
    const root = show(page(course("A 1")), keyFor("A 1"), "course:elsewhere");
    await waitFor(() => {
      expect(buttonsOf(root)).toContain("Clear (1)");
    });
    await act(() => {
      root.querySelector<HTMLButtonElement>("button.is-clear")?.click();
    });
    expect([...readTicks()]).toEqual(["course:elsewhere"]);
  });

  it("says how each later course stands, and how it takes this one", async () => {
    const root = show(
      page(
        course("A 1"),
        [
          { listing: "L 1", tree: and(own, course("B 1")) },
          {
            listing: "L 2",
            tree: and(own, course("B 1"), course("B 2"), course("B 3")),
          },
          { listing: "L 3", tree: and(own, grad) },
          { listing: "L 4", tree: or(own, course("B 9")) },
          { listing: "L 5", tree: concurrent(own) },
          { listing: "L 6", tree: { ...own, concurrent_ok: true } },
          { listing: "L 7", tree: own, exclusions: ["B 1"] },
        ],
        ["X 1"],
      ),
      keyFor("B 1"),
    );
    await waitFor(() => {
      expect(statusOf(root, "L 1")).toBe("✓ You'd meet the requisites");
    });
    expect(statusOf(root, "L 2")).toBe(
      "Partly met · Also requires B 2 and B 3",
    );
    expect(statusOf(root, "L 3")).toBe(
      "Also requires graduate/\u200bprofessional standing",
    );
    expect(roleOf(root, "L 3")).toBeUndefined();
    expect(roleOf(root, "L 4")).toBe("PSYCH 403 is one option");
    expect(roleOf(root, "L 5")).toBe("Take at the same time as PSYCH 403");
    expect(roleOf(root, "L 6")).toBe("Can be taken at the same time");
    expect(statusOf(root, "L 7")).toBe(
      "Not open to students with credit for B 1.",
    );
    expect(root.querySelector(".pq-later-met")?.textContent).toContain(
      "for 4 of these",
    );
    // A student kept out of this course isn't told a later one opens.
    await act(() => {
      writeTicks(new Set([keyFor("B 1"), keyFor("X 1")]));
    });
    expect(statusOf(root, "L 1")).toBe("Also requires B 1");
  });

  it("never sums up a later course it couldn't read", async () => {
    const text = "PSYCH 403 and two of its kind";
    const root = show(
      page(course("A 1"), [
        {
          listing: "L 1",
          text,
          coverage: Coverage.PARTIAL,
          tree: and(own, { type: "unparsed", text: "two of its kind" }),
        },
        { listing: "L 2" },
      ]),
      keyFor("A 1"),
    );
    await waitFor(() => {
      expect(resultOf(root)).toContain("met");
    });
    expect(statusOf(root, "L 1")).toBe(`Its requisites: ${text}`);
    expect(statusOf(root, "L 2")).toBe("See its page for its requisites");
  });

  it("keeps every option of a long choice and every subject", () => {
    const options = ["1", "2", "3", "4", "5", "6", "7"];
    const root = show(
      page(
        or(...options.map((n) => course(`A ${n}`))),
        ["A", "B", "C", "D", "E", "F", "G", "H", "I"].map((letter) => ({
          listing: `S${letter} 1`,
          tree: own,
        })),
      ),
    );
    expect(
      root.querySelectorAll("[data-prereq-before] [data-prereq-card]"),
    ).toHaveLength(7);
    expect(root.querySelectorAll("[data-prereq-subject]")).toHaveLength(9);
    const buttons = buttonsOf(root).join("|");
    expect(buttons).toContain("Show 3 more");
    expect(buttons).toContain("Show 3 more subjects");
  });
});
