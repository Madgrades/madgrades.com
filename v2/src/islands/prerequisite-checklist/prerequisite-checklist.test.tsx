// @vitest-environment jsdom
import { act, fireEvent, render, waitFor } from "@testing-library/preact";
import { beforeEach, describe, expect, it } from "vitest";
import { readTicks, writeTicks } from "../../api/browser/prerequisite-ticks.ts";
import type { PrerequisiteChecklistProps } from "./prerequisite-checklist.tsx";
import { PrerequisiteChecklist } from "./prerequisite-checklist.tsx";
import { Understood } from "./prerequisite-checklist.stories.tsx";

const excluded = (code: string, listing: string) => ({
  key: `course:${code}`,
  listing,
  title: `Course ${listing}`,
  href: `/courses/${code}`,
  grades: { kind: "none" as const },
  barsLabel: "No grades",
});

const props = {
  ...Understood.args,
  exclusions: [
    excluded("chem109", "CHEM 109"),
    excluded("chem115", "CHEM 115"),
  ],
} as PrerequisiteChecklistProps;

/** A list's first item, which the test needs to exist. */
function first<T>(list: readonly T[]): T {
  const [item] = list;
  if (item === undefined) {
    throw new Error("expected at least one");
  }
  return item;
}

const warningOf = (listing: string) =>
  `You checked ${listing} as taken, so you can't also take this course for credit.`;

describe("PrerequisiteChecklist's exclusions warning", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("offers to uncheck the course it names, under the warning and under the result", async () => {
    writeTicks(new Set(["course:chem109", "course:mgeo"]));
    const { container, getAllByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await waitFor(() => {
      expect(container.textContent).toContain(warningOf("CHEM 109"));
    });
    expect(getAllByRole("button", { name: "Uncheck CHEM 109" })).toHaveLength(
      2,
    );
    expect(getAllByRole("button", { name: /^Uncheck/ })).toHaveLength(2);

    await act(() => {
      fireEvent.click(
        first(getAllByRole("button", { name: "Uncheck CHEM 109" })),
      );
    });
    // Only that check goes; the warning and every button with it.
    expect([...readTicks()]).toEqual(["course:mgeo"]);
    await waitFor(() => {
      expect(container.textContent).not.toContain("You checked");
    });
    expect(container.querySelectorAll("[data-prereq-uncheck]")).toHaveLength(0);
    // Focus stays where the button was, and the change is said.
    const block = container.querySelector("[data-prereq-exclusions]");
    await waitFor(() => {
      expect(document.activeElement).toBe(block);
    });
    expect(container.querySelector("[data-prereq-undone]")?.textContent).toBe(
      "CHEM 109 is no longer checked as taken.",
    );
  });

  it("moves focus to the next course's button, then back to the result's box", async () => {
    writeTicks(new Set(["course:chem109", "course:chem115", "course:mgeo"]));
    const { container, queryAllByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await waitFor(() => {
      expect(container.textContent).toContain(warningOf("CHEM 109, CHEM 115"));
    });
    const result = container.querySelector(".pq-result");
    const underResult = () =>
      [...(result?.querySelectorAll("button") ?? [])].filter((button) =>
        button.textContent.startsWith("Uncheck"),
      );
    await act(() => {
      fireEvent.click(first(underResult()));
    });
    await waitFor(() => {
      expect(underResult().map((button) => button.textContent)).toEqual([
        "Uncheck CHEM 115",
      ]);
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(underResult()[0]);
    });
    // Each uncheck is said, even with the warning still showing.
    const said = container.querySelector("[data-prereq-undone]");
    expect(said?.textContent).toBe("CHEM 109 is no longer checked as taken.");
    await act(() => {
      fireEvent.click(first(underResult()));
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(result);
    });
    expect(said?.textContent).toBe("CHEM 115 is no longer checked as taken.");
    expect(queryAllByRole("button", { name: /^Uncheck/ })).toHaveLength(0);
  });

  it("forgets an uncheck once the course is checked again", async () => {
    writeTicks(new Set(["course:chem109"]));
    const { container, getAllByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await waitFor(() => {
      expect(container.textContent).toContain(warningOf("CHEM 109"));
    });
    await act(() => {
      fireEvent.click(
        first(getAllByRole("button", { name: "Uncheck CHEM 109" })),
      );
    });
    const said = () =>
      container.querySelector("[data-prereq-undone]")?.textContent;
    await waitFor(() => {
      expect(said()).toBe("CHEM 109 is no longer checked as taken.");
    });
    // Checked again on another page: nothing is said as undone.
    await act(() => {
      writeTicks(new Set(["course:chem109"]));
    });
    await waitFor(() => {
      expect(said()).toBe("");
    });
    // A Clear or another tab removing it isn't said as this button's doing.
    await act(() => {
      writeTicks(new Set());
    });
    await waitFor(() => {
      expect(container.textContent).not.toContain("You checked");
    });
    expect(said()).toBe("");
  });
});
