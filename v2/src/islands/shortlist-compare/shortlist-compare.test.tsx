// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  shareDrawerEvent,
  type ShareDrawerDetail,
} from "../../domain/share/share-url.ts";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import {
  readShortlist,
  writeShortlist,
  writeShortlistView,
} from "../../api/browser/shortlist-storage.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import {
  shortlistLimit,
  type ShortlistCourse,
} from "../../domain/shortlist/shortlist.ts";
import {
  ShortlistCompare,
  type ShortlistCompareLabels,
} from "./shortlist-compare.tsx";

const labels: ShortlistCompareLabels = {
  emptyTitle: "No courses saved yet",
  emptyBody:
    "Save courses from search results or any course page to compare them side by side.",
  browseCourses: "Browse courses",
  loading: "Loading saved courses...",
  loadError: "Could not load your saved courses.",
  retry: "Try again",
  share: "Share",
  shareTitle: "My shortlist",
  clearAll: "Clear ({count})",
  saveAll: "Save all to my shortlist",
  savedAll: "All saved",
  viewMine: "View my shortlist",
  sharedNotice: "Viewing a shared list",
  sharedEmpty: "None of the courses in this link were found.",
  saveCourse: "Save",
  savedCourse: "Saved",
  saveCourseAria: "Save {course} to my shortlist",
  unsaveCourseAria: "Remove {course} from my shortlist",
  saveFullHint: "Shortlist holds up to 20 courses",
  remove: "Remove",
  removeAria: "Remove {course} from shortlist",
  gpaLabel: "All-time Avg GPA",
  gradesCompact: "{count} grades",
  noGrades: "No grades on record.",
  perYear: "~{count} students graded a year",
  everyTerm: "Every term",
  fallOnly: "Fall only",
  springOnly: "Spring only",
  summerOnly: "Summer",
  occasionally: "Occasionally",
  springShort: "Spr",
  summerShort: "Sum",
  missingTerms: "No data for shaded terms",
  fallShort: "Fall",
  tableGrade: "Grade",
  tableShare: "Share",
  tableCount: "Count",
  addCourseLabel: "Add a course",
  addCoursePlaceholder: "Add a course (e.g. COMP SCI 300)",
  addCourseAdded: "Added",
  addCourseNoResults: "No matching courses.",
  addCourseUnavailable: "Search is unavailable.",
  viewLabel: "Comparison layout",
  viewColumns: "Columns",
  viewCards: "Cards",
  gradesRowLabel: "Grades",
  totalGradesLabel: "Total grades",
  studentsPerYearLabel: "Students graded / yr",
  perYearCompact: "~{count}/yr",
  whenOfferedLabel: "When offered",
  lastTaughtLabel: "Last taught",
  levelLabel: "Level",
  levelBand: "{level}-level",
  levelUnder100: "Under 100-level",
  levelUnknown: "No level",
  genEdLabel: "Gen Ed and Breadth",
  genEdItem: "{label}: {value}",
  genEdNone: "No Gen Ed or breadth in the course catalog",
  noGradesReported: "No grades reported",
  offeringUnknown: "Not known",
  catalogAttribution: {
    disclaimer:
      "Not official, and may be wrong or out of date. Check UW-Madison's official <0>course catalog (the Guide)</0> and your <1>Degree Audit (DARS)</1>.",
    sourceLabel: "Source:",
    sourceItem: "{course}: {source}",
    archivedCopyTitle:
      "Madgrades' archived copy of this document, in case UW's link changes",
  },
};

const sampleSuggestions: readonly CourseSuggestion[] = [
  {
    id: "course-gxsj",
    code: "gxsj",
    number: "577",
    subjectCodes: ["266"],
    codes: ["COMP SCI 577"],
    title: "Introduction to Algorithms",
  },
  {
    id: "course-gmup",
    code: "gmup",
    number: "340",
    subjectCodes: ["600"],
    codes: ["MATH 340"],
    title: "Elementary Matrix and Linear Algebra",
  },
];

function fakeSuggestClient(
  courses: readonly CourseSuggestion[] = sampleSuggestions,
): BrowserApi {
  return {
    suggest: vi.fn(() =>
      Promise.resolve({
        courses,
        subjects: [],
        instructors: [],
        designations: [],
      }),
    ),
    searchCourses: vi.fn(() => Promise.resolve(courses)),
    searchInstructors: vi.fn(() => Promise.resolve([])),
    searchSubjects: vi.fn(() => Promise.resolve([])),
  };
}

const sampleCourses: readonly ShortlistCourse[] = [
  {
    code: "gxsj",
    title: "Introduction to Algorithms",
    href: "/courses/gxsj/introduction-to-algorithms",
    listings: ["COMP SCI 577"],
    grades: {
      kind: "graded",
      counts: { A: 300, AB: 150, B: 250, BC: 120, C: 100, D: 40, F: 20 },
    },
    gpa: 3.09,
    gpaPlace: "about B",
    totalGraded: 980,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [
      {
        year: 2026,
        spring: { status: "offered" },
        summer: { status: "not-offered" },
        fall: { status: "offered" },
      },
    ],
    gradedPerYear: 1200,
    lastTaught: "Spring 2026",
    level: 500,
  },
  {
    code: "gmup",
    title: "Elementary Matrix and Linear Algebra",
    href: "/courses/gmup/elementary-matrix-and-linear-algebra",
    listings: ["MATH 340"],
    grades: {
      kind: "graded",
      counts: { A: 500, AB: 180, B: 170, BC: 70, C: 50, D: 20, F: 10 },
    },
    gpa: 3.41,
    gpaPlace: "about AB",
    totalGraded: 1000,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [
      {
        year: 2026,
        spring: { status: "offered" },
        summer: { status: "offered" },
        fall: { status: "offered" },
      },
    ],
    gradedPerYear: 1600,
    lastTaught: "Spring 2026",
    level: 300,
  },
];

describe("ShortlistCompare", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/shortlist");
  });

  it("shows empty state when no courses are saved", () => {
    render(<ShortlistCompare labels={labels} locale="en" />);
    expect(screen.getByText("No courses saved yet")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Browse courses" }).getAttribute("href"),
    ).toBe("/search");
  });

  it("loads saved courses in Columns mode by default, shares a scale, and supports removal", async () => {
    writeShortlist(["gxsj", "gmup"]);
    const loadCourses = vi.fn((codes: readonly string[]) =>
      Promise.resolve(sampleCourses.filter((c) => codes.includes(c.code))),
    );
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        loadCourses={loadCourses}
      />,
    );

    expect(
      await screen.findByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Columns" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("~1.2K/yr")).toBeTruthy();
    expect(screen.getByText("500-level")).toBeTruthy();
    expect(screen.getByText("300-level")).toBeTruthy();
    expect(screen.getAllByText("Spring 2026")).toHaveLength(2);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      }),
    );
    expect(
      await screen.findByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeNull();
  });

  it("toggles between Columns and Cards and remembers the choice in localStorage", () => {
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );

    expect(screen.getByRole("button", { name: "Columns" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByText("~1,200 students graded a year")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("~1,200 students graded a year")).toBeTruthy();
    expect(screen.getAllByText("50%").length).toBeGreaterThanOrEqual(1);

    cleanup();
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );
    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("~1,200 students graded a year")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    expect(screen.getByRole("button", { name: "Columns" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("~1.2K/yr")).toBeTruthy();
  });

  it("renders a shared shortlist with live bookmarks and Save all", () => {
    writeShortlist(["kxsx", "gxsj"]);
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );
    expect(screen.getByText("Viewing a shared list")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();

    // gxsj is already in localStorage; gmup is not.
    const algoBookmark = screen.getByRole("button", {
      name: "Remove Introduction to Algorithms from my shortlist",
    });
    const linearBookmark = screen.getByRole("button", {
      name: "Save Elementary Matrix and Linear Algebra to my shortlist",
    });
    expect(algoBookmark).toHaveAttribute("aria-pressed", "true");
    expect(linearBookmark).toHaveAttribute("aria-pressed", "false");

    // Save all merges into localStorage without overwriting existing kxsx.
    fireEvent.click(
      screen.getByRole("button", { name: "Save all to my shortlist" }),
    );
    expect(readShortlist()).toEqual(["kxsx", "gxsj", "gmup"]);
    expect(screen.getByRole("button", { name: "All saved" })).toBeDisabled();
    // The button's bookmark turns into a check.
    expect(
      screen
        .getByRole("button", { name: "All saved" })
        .querySelector("path")
        ?.getAttribute("d"),
    ).toBe("m5 12 5 5 9-10");
    expect(
      screen.getByRole("button", {
        name: "Remove Elementary Matrix and Linear Algebra from my shortlist",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    // Toggling an individual bookmark removes only that course and re-enables Save all.
    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Introduction to Algorithms from my shortlist",
      }),
    );
    expect(readShortlist()).toEqual(["kxsx", "gmup"]);
    expect(
      screen.getByRole("button", {
        name: "Save Introduction to Algorithms to my shortlist",
      }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "Save all to my shortlist" }),
    ).not.toBeDisabled();
    expect(screen.queryByRole("combobox", { name: "Add a course" })).toBeNull();
  });

  it.each(["columns", "cards"] as const)(
    "shows the catalog's details in %s only when a course has them",
    (view) => {
      const { unmount } = render(
        <ShortlistCompare
          labels={labels}
          locale="en"
          isSharedView
          initialView={view}
          sharedCourses={sampleCourses}
        />,
      );
      expect(screen.queryByText("Gen Ed and Breadth")).toBeNull();
      unmount();

      const [first, second] = sampleCourses;
      if (first === undefined || second === undefined) {
        throw new Error("two sample courses");
      }
      render(
        <ShortlistCompare
          labels={labels}
          locale="en"
          isSharedView
          initialView={view}
          sharedCourses={[
            {
              ...first,
              catalogLevel: "Advanced",
              genEd: [
                {
                  label: "Breadth",
                  value: "Natural Science",
                  href: "/search?designation=breadth%2Fnatural-science",
                },
              ],
            },
            second,
          ]}
        />,
      );
      // Once as the table's row, or once per card.
      expect(screen.getAllByText("Gen Ed and Breadth")).toHaveLength(
        view === "columns" ? 1 : 2,
      );
      expect(
        screen
          .getByRole("link", { name: "Breadth: Natural Science" })
          .getAttribute("href"),
      ).toBe("/search?designation=breadth%2Fnatural-science");
      expect(screen.getByText("Advanced")).toBeTruthy();
      // The course without them gets a dash a screen reader can name.
      expect(
        screen.getByText("No Gen Ed or breadth in the course catalog"),
      ).toHaveClass("visually-hidden");
    },
  );

  it("gives each card detail its own grid row so the labels line up across cards", () => {
    const [first, second] = sampleCourses;
    if (first === undefined || second === undefined) {
      throw new Error("two sample courses");
    }
    const { container } = render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        initialView="cards"
        sharedCourses={[
          {
            ...first,
            catalogLevel: "Advanced",
            genEd: [
              { label: "Breadth", value: "Natural Science", href: undefined },
            ],
          },
          // Has a number level but nothing from the catalog.
          second,
        ]}
      />,
    );
    const grid = container.querySelector<HTMLElement>(".shortlist-grid");
    expect(grid?.style.getPropertyValue("--card-rows")).toBe("7");
    for (const card of container.querySelectorAll(".shortlist-col")) {
      const rows = [
        ...card.querySelectorAll<HTMLElement>(".shortlist-details"),
      ].map((details) => details.style.gridRow);
      expect(rows).toEqual(["6", "7"]);
    }
    // An unlinked label is plain text, and the second card gets a Gen Ed dash.
    expect(screen.getByText("Breadth: Natural Science").tagName).toBe("SPAN");
    expect(
      screen.getByText("No Gen Ed or breadth in the course catalog"),
    ).toHaveClass("visually-hidden");
  });

  it("allows removing courses from a shared shortlist without mutating localStorage", () => {
    writeShortlist(["gxsj"]);
    const replaceState = vi.spyOn(window.history, "replaceState");
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      }),
    );

    expect(
      screen.queryByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeNull();
    expect(
      screen.getByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeTruthy();
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/shortlist?courses=gmup",
    );
    // Personal localStorage shortlist was not touched.
    expect(readShortlist()).toEqual(["gxsj"]);
    replaceState.mockRestore();
  });

  it("lets visitors add courses inline and hides the picker at the limit", async () => {
    const suggestClient = fakeSuggestClient();
    const templateCourse = sampleCourses[0];
    if (templateCourse === undefined) {
      throw new Error("Expected sampleCourses to have at least one course");
    }
    const loadCourses = vi.fn((codes: readonly string[]) =>
      Promise.resolve(
        codes.map(
          (code, i) =>
            sampleCourses.find((c) => c.code === code) ?? {
              ...templateCourse,
              code,
              title: `Course ${String(i + 1)}`,
              listings: [`SUBJ ${String(100 + i)}`],
            },
        ),
      ),
    );
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        loadCourses={loadCourses}
        suggestClient={suggestClient}
      />,
    );

    const input = screen.getByRole("combobox", { name: "Add a course" });
    fireEvent.input(input, { target: { value: "algo" } });

    const algoOption = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    fireEvent.click(algoOption);

    expect(
      await screen.findByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();

    // Searching again marks the already-added course as Added.
    const toolbarInput = screen.getByRole("combobox", { name: "Add a course" });
    fireEvent.input(toolbarInput, { target: { value: "math" } });
    const addedOption = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    expect(addedOption).toHaveAttribute("aria-disabled", "true");
    expect(addedOption).toHaveTextContent("Added");

    // Filling the shortlist to the limit (20) hides the inline picker.
    const fullCodes = Array.from(
      { length: shortlistLimit },
      (_, i) => `c${String(i + 1)}`,
    );
    writeShortlist(fullCodes);
    expect(
      await screen.findByRole("link", {
        name: `Course ${String(shortlistLimit)}`,
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Add a course" })).toBeNull();
  });

  it("honors ?view= over localStorage and includes the active view in Share", () => {
    writeShortlistView("columns");
    window.history.replaceState(
      null,
      "",
      "/shortlist?courses=gxsj,gmup&view=cards",
    );
    const shared: ShareDrawerDetail[] = [];
    const onShare = (event: Event) => {
      shared.push((event as CustomEvent<ShareDrawerDetail>).detail);
    };
    window.addEventListener(shareDrawerEvent, onShare);

    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );

    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("~1,200 students graded a year")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(shared.at(-1)?.url).toBe(
      `${window.location.origin}/shortlist?courses=gxsj,gmup&view=cards`,
    );

    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(shared.at(-1)?.url).toBe(
      `${window.location.origin}/shortlist?courses=gxsj,gmup&view=columns`,
    );
    window.removeEventListener(shareDrawerEvent, onShare);
  });

  it("includes active timeframe in Share and renders fallback notices in Columns and Cards", () => {
    const shared: ShareDrawerDetail[] = [];
    const onShare = (event: Event) => {
      shared.push((event as CustomEvent<ShareDrawerDetail>).detail);
    };
    window.addEventListener(shareDrawerEvent, onShare);
    const [firstCourse, secondCourse] = sampleCourses;
    if (firstCourse === undefined || secondCourse === undefined) {
      throw new Error("missing fixture");
    }
    const fallbackCourse = {
      ...firstCourse,
      timeframeFallback: "Last taught Fall 2017 · showing all time",
    };

    render(
      <ShortlistCompare
        labels={{
          ...labels,
          gpaLabel: "Last 5 yrs Avg GPA",
          allTimeGpaLabel: "All-time Avg GPA",
        }}
        locale="en"
        isSharedView
        sharedCourses={[fallbackCourse, secondCourse]}
        timeframe={{ kind: "preset", preset: "5y" }}
      />,
    );

    expect(
      screen.getByText("Last taught Fall 2017 · showing all time"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(shared.at(-1)?.url).toBe(
      `${window.location.origin}/shortlist?courses=gxsj,gmup&view=columns&range=5y`,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(screen.getByText("All-time Avg GPA")).toBeTruthy();
    expect(screen.getByText("Last 5 yrs Avg GPA")).toBeTruthy();
    window.removeEventListener(shareDrawerEvent, onShare);
  });

  it("shows spinner and skeleton rows immediately on keystroke and clears when emptied", () => {
    const suggestClient = {
      suggest: vi.fn(() => new Promise<never>(() => undefined)),
      searchCourses: vi.fn(),
      searchInstructors: vi.fn(),
      searchSubjects: vi.fn(),
    };
    const { container } = render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        suggestClient={suggestClient}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Add a course" });
    fireEvent.input(input, { target: { value: "cs" } });

    expect(container.querySelector(".shortlist-add-spinner")).not.toBeNull();
    expect(container.querySelectorAll(".shortlist-add-skel-row").length).toBe(
      3,
    );
    expect(container.querySelector(".picker-skel")).not.toBeNull();

    fireEvent.input(input, { target: { value: "" } });
    expect(container.querySelector(".shortlist-add-spinner")).toBeNull();
    expect(container.querySelector(".shortlist-add-skel-row")).toBeNull();
  });

  it("shows catalog disclaimer and Guide citations when catalog tags are present", () => {
    const [firstCourse, secondCourse] = sampleCourses;
    if (firstCourse === undefined || secondCourse === undefined) {
      throw new Error("missing fixture");
    }
    const taggedFirst: ShortlistCourse = {
      ...firstCourse,
      catalogLevel: "Advanced",
      catalogSource: {
        label: "UW's 2026\u2060–\u206027 course catalog, page 811",
        href: "/sources/guide/abc.pdf#page=811",
      },
    };
    const taggedSecond: ShortlistCourse = {
      ...secondCourse,
      catalogLevel: "Intermediate",
      catalogSource: {
        label: "UW's 2026\u2060–\u206027 course catalog, page 2145",
        href: "/sources/guide/abc.pdf#page=2145",
      },
    };

    const { unmount } = render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={[taggedFirst, secondCourse]}
      />,
    );
    expect(screen.getByText(/Not official/)).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "course catalog (the Guide)" })
        .getAttribute("href"),
    ).toBe("https://guide.wisc.edu/courses/");
    expect(
      screen
        .getByRole("link", { name: "Degree Audit (DARS)" })
        .getAttribute("href"),
    ).toBe("https://registrar.wisc.edu/dars/");
    expect(
      screen
        .getByRole("link", {
          name: /UW's 2026\u2060–\u206027 course catalog, page 811/,
        })
        .getAttribute("href"),
    ).toBe("/sources/guide/abc.pdf#page=811");
    unmount();

    // Multiple cited courses identify each course's page, in both views.
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        initialView="cards"
        sharedCourses={[taggedFirst, taggedSecond]}
      />,
    );
    expect(
      screen
        .getByRole("link", {
          name: /COMP SCI 577: UW's 2026\u2060–\u206027 course catalog, page 811/,
        })
        .getAttribute("href"),
    ).toBe("/sources/guide/abc.pdf#page=811");
    expect(
      screen
        .getByRole("link", {
          name: /MATH 340: UW's 2026\u2060–\u206027 course catalog, page 2145/,
        })
        .getAttribute("href"),
    ).toBe("/sources/guide/abc.pdf#page=2145");
  });

  it("omits catalog disclaimer and Guide citations when no course has catalogSource", () => {
    const { container } = render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );
    expect(container.querySelector(".shortlist-catalog-source")).toBeNull();
  });

  it("says when a term has no data instead of showing it as not offered", () => {
    const [course] = sampleCourses;
    if (course === undefined) throw new Error("there is a sample course");
    const { container } = render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        initialView="cards"
        sharedCourses={[
          {
            ...course,
            recentYears: [
              {
                year: 2025,
                spring: { status: "offered" },
                summer: { status: "missing", label: "Summer 2025: no data" },
                fall: { status: "not-offered" },
              },
            ],
          },
        ]}
      />,
    );
    const pills = [...container.querySelectorAll(".shortlist-term-pill")];
    expect(pills.map((pill) => pill.className)).toEqual([
      "shortlist-term-pill offered",
      "shortlist-term-pill missing",
      "shortlist-term-pill",
    ]);
    expect(pills[1]?.textContent).toContain("Summer 2025: no data");
    expect(container.textContent).toContain("No data for shaded terms");
  });
});
