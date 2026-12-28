// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/preact";
import { hydrate } from "preact";
import renderToString from "preact-render-to-string";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readTicks, writeTicks } from "../../api/browser/prerequisite-ticks.ts";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import type { PrerequisiteChecklistProps } from "./prerequisite-checklist.tsx";
import { PrerequisiteChecklist } from "./prerequisite-checklist.tsx";
import { Understood } from "./prerequisite-checklist.stories.tsx";

const course = (n: number): Requirement => ({
  kind: "course",
  listing: `MATH ${String(n)}`,
  key: `course:m${String(n)}`,
  timing: n === 1 ? "before-or-with" : "before",
  minGrade: undefined,
});

// Seven options: four rows, then "Show 3 more".
const props = {
  ...Understood.args,
  requirement: {
    kind: "understood",
    tree: {
      kind: "any",
      parts: [1, 2, 3, 4, 5, 6, 7].map(course),
    },
  },
  labels: { ...Understood.args?.labels, showMore: { 3: "Show 3 more" } },
} as PrerequisiteChecklistProps;

const box = (root: ParentNode, name: string) => {
  const found = root.querySelector<HTMLInputElement>(
    `input[aria-label="I've taken ${name}"]`,
  );
  if (found === null) {
    throw new Error(`no checkbox for ${name}`);
  }
  return found;
};
const result = (root: ParentNode) => root.querySelector("[data-prereq-result]");

describe("checking a requisite", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    writeTicks(new Set());
  });

  it("has an empty status region before the first check, and fills it", async () => {
    const { container } = render(<PrerequisiteChecklist {...props} />);
    const region = result(container);
    expect(region?.getAttribute("role")).toBe("status");
    expect(region?.textContent).toBe("");
    await act(() => {
      fireEvent.click(box(container, "MATH 1"));
    });
    expect(result(container)).toBe(region);
    expect(region?.textContent).toBe(props.labels.met);
  });

  it("adds nothing above the rows, and Clear focuses the first box", async () => {
    const { container, getByRole } = render(
      <PrerequisiteChecklist {...props} />,
    );
    await act(() => {
      fireEvent.click(box(container, "MATH 2"));
    });
    const clear = getByRole("button", { name: "Clear (1)" });
    expect(
      box(container, "MATH 1").compareDocumentPosition(clear) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await act(() => {
      fireEvent.click(clear);
    });
    expect(document.activeElement).toBe(box(container, "MATH 1"));
    expect(readTicks().size).toBe(0);
  });

  it("works when the browser refuses storage", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { container } = render(<PrerequisiteChecklist {...props} />);
    await act(() => {
      fireEvent.click(box(container, "MATH 1"));
    });
    await act(() => {
      fireEvent.click(box(container, "MATH 2"));
    });
    expect(box(container, "MATH 1").checked).toBe(true);
    expect(box(container, "MATH 2").checked).toBe(true);
  });

  it("keeps a check made before the page's script ran", async () => {
    writeTicks(new Set(["course:elsewhere"]));
    const root = document.createElement("div");
    document.body.append(root);
    root.innerHTML = renderToString(<PrerequisiteChecklist {...props} />);
    box(root, "MATH 1").checked = true;
    await act(() => {
      hydrate(<PrerequisiteChecklist {...props} />, root);
    });
    expect(box(root, "MATH 1").checked).toBe(true);
    expect([...readTicks()].sort()).toEqual(["course:elsewhere", "course:m1"]);
    root.remove();
  });

  it("has every row in the HTML and opens a fold that hides a check", async () => {
    const html = renderToString(<PrerequisiteChecklist {...props} />);
    expect(html).toContain("MATH 7");
    expect(html).not.toMatch(/<details[^>]* open/);
    writeTicks(new Set(["course:m7"]));
    const { container } = render(<PrerequisiteChecklist {...props} />);
    await act(() => Promise.resolve());
    expect(container.querySelector("details")?.open).toBe(true);
  });

  it("names the group and ties a row's note to its box", () => {
    const { getByRole, container } = render(
      <PrerequisiteChecklist {...props} />,
    );
    expect(
      getByRole("group", { name: props.labels.oneOfThese }).contains(
        box(container, "MATH 1"),
      ),
    ).toBe(true);
    const note = box(container, "MATH 1").getAttribute("aria-describedby");
    expect(document.getElementById(note ?? "")?.textContent).toBe(
      props.labels.sameTimeOk,
    );
  });
});
