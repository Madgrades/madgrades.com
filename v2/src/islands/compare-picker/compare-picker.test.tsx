// @vitest-environment jsdom
import { fireEvent, render, waitFor } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import { ComparePicker, type ComparePickerLabels } from "./compare-picker.tsx";

const labels: ComparePickerLabels = {
  searchLabel: "Search for a course to compare",
  searchPlaceholder: "Search courses",
  hint: "Type a subject, number, or title to pick a course.",
  noResults: "No matching courses found.",
  unavailable: "Search is unavailable right now.",
  current: "Current",
  browseAll: "Browse all courses",
  gradeDistribution: "Grade distribution: {shares}",
};

const suggestions: readonly CourseSuggestion[] = [
  {
    id: "c1",
    code: "gxsj",
    number: "577",
    subjectCodes: ["266"],
    codes: ["COMP SCI 577"],
    title: "Introduction to Algorithms",
    grades: {
      kind: "graded",
      counts: { A: 40, AB: 20, B: 20, BC: 10, C: 5, D: 3, F: 2 },
    },
  },
  {
    id: "c2",
    code: "gmup",
    number: "340",
    subjectCodes: ["600"],
    codes: ["MATH 340"],
    title: "Elementary Matrix and Linear Algebra",
    grades: {
      kind: "graded",
      counts: { A: 20, AB: 15, B: 35, BC: 15, C: 10, D: 3, F: 2 },
    },
  },
];

function mockClient(courses: readonly CourseSuggestion[]): BrowserApi {
  return {
    suggest: vi.fn().mockResolvedValue({
      courses,
      subjects: [],
      instructors: [],
    }),
    searchCourses: vi.fn(),
    searchInstructors: vi.fn(),
    searchSubjects: vi.fn(),
  };
}

// jsdom has no modal dialogs; the shell needs only open and close.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  },
  close: {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    },
  },
});

/** The overlay shell's dialog the page draws the picker in, closed or open. */
function shell(open = false): { container: HTMLDialogElement } {
  const dialog = document.createElement("dialog");
  dialog.open = open;
  dialog.id = "compare-picker";
  dialog.dataset.overlaySheet = "";
  document.body.append(dialog);
  return { container: dialog };
}

describe("ComparePicker", () => {
  it("opens from a trigger link, searches /suggest, shows mini grade preview, and navigates on pick", async () => {
    const client = mockClient(suggestions);
    const onNavigate = vi.fn();

    const trigger = document.createElement("a");
    trigger.href = "/search?compareWith=gxsj";
    trigger.dataset.comparePicker = "";
    trigger.dataset.compareMode = "add";
    trigger.dataset.compareHeading = "Compare with COMP SCI 577";
    trigger.textContent = "Compare";
    document.body.append(trigger);

    const { container: dialog } = shell();
    const heading = document.createElement("h2");
    heading.dataset.overlayTitle = "";
    dialog.append(heading);
    try {
      const { getAllByRole, getByRole, getByText } = render(
        <ComparePicker
          firstCourse={{ code: "gxsj", title: "Introduction to Algorithms" }}
          excludeCodes={["gxsj"]}
          defaultHeading="Compare with COMP SCI 577"
          defaultFallbackHref="/search?compareWith=gxsj"
          labels={labels}
          client={client}
          onNavigate={onNavigate}
        />,
        { container: dialog },
      );

      fireEvent.click(trigger);
      // The shell opens on its own history entry with the trigger's title.
      expect(dialog.open).toBe(true);
      expect(history.state).toEqual({ overlay: "compare-picker" });
      expect(heading.textContent).toBe("Compare with COMP SCI 577");

      const input = getByRole("combobox");
      fireEvent.input(input, { target: { value: "linear" } });

      await waitFor(() => {
        expect(getByText("Elementary Matrix and Linear Algebra")).toBeTruthy();
      });

      expect(getByText("MATH 340")).toBeTruthy();
      expect(getByText("Current")).toBeTruthy();
      // Every bar alike, labelled with every grade's share, never "most
      // common".
      const sparks = getAllByRole("img", {
        name: /^Grade distribution: A \d+%, AB \d+%, B \d+%, BC \d+%, C \d+%, D \d+%, F \d+%$/,
      });
      expect(sparks.length).toBeGreaterThan(0);
      for (const spark of sparks) {
        expect(spark.querySelector("rect[class]")).toBeNull();
      }

      // Keyboard navigation selects the second option and navigates.
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onNavigate).toHaveBeenCalledWith(
        "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
      );
    } finally {
      trigger.remove();
    }
  });

  it("shows empty and error messages cleanly", async () => {
    const emptyClient = mockClient([]);
    const { getByRole, getByText, rerender } = render(
      <ComparePicker
        firstCourse={{ code: "gxsj", title: "Introduction to Algorithms" }}
        excludeCodes={["gxsj"]}
        defaultHeading="Compare with COMP SCI 577"
        defaultFallbackHref="/search?compareWith=gxsj"
        labels={labels}
        client={emptyClient}
      />,
      shell(true),
    );

    const input = getByRole("combobox");
    fireEvent.input(input, { target: { value: "zzzz" } });
    await waitFor(() => {
      expect(getByText("No matching courses found.")).toBeTruthy();
    });

    const failingClient: BrowserApi = {
      suggest: vi.fn().mockRejectedValue(new Error("offline")),
      searchCourses: vi.fn(),
      searchInstructors: vi.fn(),
      searchSubjects: vi.fn(),
    };
    rerender(
      <ComparePicker
        firstCourse={{ code: "gxsj", title: "Introduction to Algorithms" }}
        excludeCodes={["gxsj"]}
        defaultHeading="Compare with COMP SCI 577"
        defaultFallbackHref="/search?compareWith=gxsj"
        labels={labels}
        client={failingClient}
      />,
    );

    fireEvent.input(input, { target: { value: "math" } });
    await waitFor(() => {
      expect(getByText("Search is unavailable right now.")).toBeTruthy();
    });
  });

  it("shows spinner and skeleton rows immediately on keystroke and clears when emptied", () => {
    const pendingClient: BrowserApi = {
      suggest: vi.fn(() => new Promise<never>(() => undefined)),
      searchCourses: vi.fn(),
      searchInstructors: vi.fn(),
      searchSubjects: vi.fn(),
    };
    const { container, getByRole } = render(
      <ComparePicker
        firstCourse={{ code: "gxsj", title: "Introduction to Algorithms" }}
        excludeCodes={["gxsj"]}
        defaultHeading="Compare with COMP SCI 577"
        defaultFallbackHref="/search?compareWith=gxsj"
        labels={labels}
        client={pendingClient}
      />,
      shell(true),
    );

    const input = getByRole("combobox");
    fireEvent.input(input, { target: { value: "cs" } });

    expect(container.querySelector(".compare-picker-spinner")).not.toBeNull();
    expect(container.querySelectorAll(".compare-picker-skel-row").length).toBe(
      4,
    );
    expect(container.querySelector(".picker-skel")).not.toBeNull();

    fireEvent.input(input, { target: { value: "" } });
    expect(container.querySelector(".compare-picker-spinner")).toBeNull();
    expect(container.querySelector(".compare-picker-skel-row")).toBeNull();
  });

  it("sends compare_open once with the mode when a trigger opens it", () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    const trigger = document.createElement("a");
    trigger.href = "/search?compareWith=gxsj&replacing=2";
    trigger.dataset.comparePicker = "";
    trigger.dataset.compareMode = "replace-second";
    document.body.append(trigger);
    try {
      render(
        <ComparePicker
          firstCourse={{ code: "gxsj", title: "Introduction to Algorithms" }}
          excludeCodes={["gxsj"]}
          defaultHeading="Compare with COMP SCI 577"
          defaultFallbackHref="/search?compareWith=gxsj"
          labels={labels}
          client={mockClient(suggestions)}
        />,
        shell(),
      );
      fireEvent.click(trigger);
      expect(analyticsEvent).toHaveBeenCalledOnce();
      expect(analyticsEvent).toHaveBeenCalledWith("compare_open", {
        compare_mode: "replace-second",
      });
    } finally {
      trigger.remove();
      delete window.analyticsEvent;
    }
  });
});
