// @vitest-environment jsdom
import { act, fireEvent, render, waitFor } from "@testing-library/preact";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

  it("says it once, with the Uncheck button, and the result points up to it", async () => {
    writeTicks(new Set(["course:chem109", "course:mgeo"]));
    const { container, getAllByRole, getByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await waitFor(() => {
      expect(container.textContent).toContain(warningOf("CHEM 109"));
    });
    expect(container.textContent.split(warningOf("CHEM 109"))).toHaveLength(2);
    expect(getAllByRole("button", { name: /^Uncheck/ })).toHaveLength(1);
    const block = container.querySelector("[data-prereq-exclusions]");
    expect(block?.querySelector("[data-prereq-uncheck]")).not.toBeNull();
    const result = container.querySelector("[data-prereq-result]");
    expect(result?.textContent).toBe(
      "You checked a course that rules this one out. See the note above.",
    );
    // The link takes focus to the box with the warning.
    const scroll = vi.fn();
    Object.defineProperty(block, "scrollIntoView", { value: scroll });
    fireEvent.click(getByRole("link", { name: "See the note above." }));
    expect(scroll).toHaveBeenCalled();
    expect(document.activeElement).toBe(block);
  });

  it("unchecks only that course, everywhere, and says so", async () => {
    writeTicks(new Set(["course:chem109", "course:mgeo"]));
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
    expect([...readTicks()]).toEqual(["course:mgeo"]);
    await waitFor(() => {
      expect(container.textContent).not.toContain("You checked");
    });
    // Focus stays in the box the button was in.
    const block = container.querySelector("[data-prereq-exclusions]");
    await waitFor(() => {
      expect(document.activeElement).toBe(block);
    });
    expect(container.querySelector("[data-prereq-undone]")?.textContent).toBe(
      "CHEM 109 is no longer checked as taken.",
    );
  });

  it("moves focus to the next course's button, then to the box", async () => {
    writeTicks(new Set(["course:chem109", "course:chem115", "course:mgeo"]));
    const { container, queryAllByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await waitFor(() => {
      expect(container.textContent).toContain(warningOf("CHEM 109, CHEM 115"));
    });
    const buttons = () => queryAllByRole("button", { name: /^Uncheck/ });
    await act(() => {
      fireEvent.click(first(buttons()));
    });
    await waitFor(() => {
      expect(buttons().map((button) => button.textContent)).toEqual([
        "Uncheck CHEM 115",
      ]);
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(buttons()[0]);
    });
    // Each uncheck is said, even with the warning still showing.
    const said = container.querySelector("[data-prereq-undone]");
    expect(said?.textContent).toBe("CHEM 109 is no longer checked as taken.");
    await act(() => {
      fireEvent.click(first(buttons()));
    });
    const block = container.querySelector("[data-prereq-exclusions]");
    await waitFor(() => {
      expect(document.activeElement).toBe(block);
    });
    expect(said?.textContent).toBe("CHEM 115 is no longer checked as taken.");
    expect(buttons()).toHaveLength(0);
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
