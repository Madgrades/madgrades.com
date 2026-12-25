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
  audience,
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
const detailsOf = (root: Element) =>
  root.querySelector("[data-prereq-result-details]");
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
      expect(resultOf(root)).toBe("You still need 1 more. one of B 1 or 2");
    });
    expect(detailsOf(root)?.querySelector(".pq-needed")?.textContent).toBe(
      "One of these B coursesB 1B 2",
    );
    expect(detailsOf(root)?.querySelector(".pq-other-ways")?.textContent).toBe(
      "Or instead:Graduate/\u200bprofessional standingConsent of instructor",
    );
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
    expect(resultOf(root)).toContain(
      "You still need 2 more, one from each group.",
    );
  });

  it("names another way's courses, and only ways that are enough", async () => {
    // MATH 221's shape: MATH 112 and 113, or 114.
    const root = show(
      page(or(and(course("A 1"), course("A 2")), course("A 3"))),
      keyFor("Z 9"),
    );
    const line = (selector: string) =>
      detailsOf(root)?.querySelector(selector)?.textContent;
    await waitFor(() => {
      expect(line(".pq-other-ways")).toBe("Or instead:A 3");
    });
    cleanup();
    const later = show(
      page(or(course("A 3"), and(course("A 1"), course("A 2")))),
      keyFor("Z 9"),
    );
    await waitFor(() => {
      expect(
        detailsOf(later)?.querySelector(".pq-other-ways")?.textContent,
      ).toBe("Or instead:A 1 and A 2");
    });
    cleanup();
    // GENETICS 467's shape: 151 replaces 101 and 102, not the CHEM course.
    const part = show(
      page(
        and(
          or(and(course("B 101"), course("B 102")), course("B 151")),
          course("C 104"),
        ),
      ),
      keyFor("B 101"),
    );
    await waitFor(() => {
      expect(resultOf(part)).toBe("You still need 2 more. B 102; C 104");
    });
    expect(detailsOf(part)?.querySelector(".pq-other-ways")).toBeNull();
    expect(
      detailsOf(part)?.querySelector("[data-prereq-part-ways]")?.textContent,
    ).toBe("Some of these have other options in the list above.");
  });

  it("keeps a placement checked on another course's page, and lets it go", async () => {
    const placement = (...targets: string[]) => ({
      type: "placement",
      targets,
      ids: targets.map((target) => `placement:${target}`),
    });
    const root = show(
      page(or(course("A 1"), placement("M 211", "M 221"))),
      "placement:M 221",
    );
    await waitFor(() => {
      expect(resultOf(root)).toContain("met");
    });
    const box = root.querySelectorAll("input")[1];
    expect(box?.checked).toBe(true);
    expect(buttonsOf(root)).toContain("Clear (1)");
    await act(() => {
      box?.click();
    });
    expect(readTicks().size).toBe(0);
  });

  it("says some students are kept out when the rest is met", async () => {
    const root = show(
      page(and(course("A 1"), audience("Not open to graduate students"))),
      keyFor("A 1"),
    );
    await waitFor(() => {
      expect(resultOf(root)).toBe(
        "Based on what you checked, you've met the requisites. Also read the note above: some students can't take this course.",
      );
    });
  });

  it("never says met to a standing the course is closed to", async () => {
    const standing = { type: "standing", levels: ["sophomore"] };
    const root = show(
      page(
        and(standing, audience("Not open to graduate/professional students")),
      ),
      "standing:graduate|standing:graduate-professional|standing:professional",
    );
    await waitFor(() => {
      expect(resultOf(root)).toBe(
        "You checked a standing this course may not be open to. See the note above.",
      );
    });
    expect(root.querySelector(".pq-result.is-met")).toBeNull();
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
          {
            listing: "L 7",
            tree: own,
            exclusions: ["B 1"],
            text: "PSYCH 403. Not open to students with credit for B 1.",
            lastSpring: 2004,
          },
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
      "Its requisites: PSYCH 403. Not open to students with credit for B 1.",
    );
    expect(cardOf(root, "L 7")?.textContent).toContain(
      "Last taught Spring 2004",
    );
    expect(cardOf(root, "L 6")?.textContent).not.toContain("Last taught");
    expect(root.querySelector(".pq-later-met")?.textContent).toContain(
      "for 4 of these",
    );
    // A student kept out of this course isn't told a later one opens.
    await act(() => {
      writeTicks(new Set([keyFor("B 1"), keyFor("X 1")]));
    });
    expect(statusOf(root, "L 1")).toBe("Also requires B 1");
  });

  it("counts a higher standing, checked on another page, for a lower minimum", async () => {
    const standing = (level: string, only = false) => ({
      type: "standing",
      levels: [level],
      only,
    });
    // COMP SCI 570's page, then GEN BUS 311's and one that names 403.
    const first = show(page(standing("junior")));
    await act(() => {
      first.querySelector<HTMLInputElement>("input")?.click();
    });
    const stored = [...readTicks()];
    cleanup();
    const root = show(
      page(standing("sophomore"), [
        { listing: "L 1", tree: and(own, standing("sophomore")) },
        { listing: "L 2", tree: and(own, standing("senior")) },
        { listing: "L 3", tree: or(own, standing("senior", true)) },
      ]),
      ...stored,
    );
    await waitFor(() => {
      expect(resultOf(root)).toContain("you've met the requisites");
    });
    expect(root.querySelector("[data-prereq-before]")?.textContent).toContain(
      "Sophomore standing or higher",
    );
    expect(root.querySelector("input")?.checked).toBe(true);
    expect(statusOf(root, "L 1")).toBe("✓ You'd meet the requisites");
    expect(statusOf(root, "L 2")).toBe(
      "Also requires senior standing or higher",
    );
    expect(roleOf(root, "L 3")).toBe(
      "Some standings or programs don't need PSYCH 403",
    );
    // Unchecking the lower standing takes back the check that met it.
    await act(() => {
      root.querySelector<HTMLInputElement>("input")?.click();
    });
    expect([...readTicks()]).toEqual([]);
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
