// @vitest-environment jsdom
// The search box's combobox contract (WAI-ARIA APG, list autocomplete):
// what the arrow keys, Enter, Escape and Tab do, and what assistive
// technology is told, with focus staying in the input throughout.
import { beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/preact";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import type {
  DesignationList,
  TagSuggestion,
} from "../../domain/course/course-tags.ts";
import {
  algorithmsWithGrades,
  compSciNames,
  searchBoxLabels,
} from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";
import { clearSuggestionCache } from "./suggestions.ts";

const linearAlgebra: CourseSuggestion = {
  ...algorithmsWithGrades,
  id: "math-340",
  code: "gmup",
  number: "340",
  subjectCodes: ["600"],
  codes: ["MATH 340"],
  title: "Elementary Matrix and Linear Algebra",
};

const compSci: Subject = {
  code: "266",
  name: "Computer Sciences",
  abbreviation: "COMP SCI",
  graded: 1,
  averageGraded: 1,
  gpa: undefined,
};

const renault: Instructor = {
  id: "i1",
  code: "vzghw",
  name: "MARC RENAULT",
  graded: 1,
  averageGraded: 1,
  gpa: undefined,
};

/** Answers every query with these suggestions, and counts the calls. */
function api(
  courses: readonly CourseSuggestion[],
  subjects: readonly Subject[] = [],
  instructors: readonly Instructor[] = [],
  designations: readonly TagSuggestion[] = [],
  designationsLead = false,
): BrowserApi & {
  readonly queries: string[];
  readonly askedForDesignations: boolean[];
} {
  const queries: string[] = [];
  const askedForDesignations: boolean[] = [];
  return {
    queries,
    askedForDesignations,
    suggest: (query, _signal, _limit, _range, withDesignations) => {
      queries.push(query);
      askedForDesignations.push(withDesignations?.designations === true);
      return Promise.resolve({
        courses,
        subjects,
        instructors,
        designations,
        designationsLead,
      });
    },
    searchCourses: () => Promise.resolve(courses),
    searchInstructors: () => Promise.resolve([]),
    searchSubjects: () => Promise.resolve([]),
  };
}

function renderBox(
  client: BrowserApi,
  variant: "header" | "hero" = "header",
  designations = false,
) {
  return render(
    <SearchBox
      variant={variant}
      subjectNamesUrl={compSciNames}
      labels={searchBoxLabels}
      client={client}
      designations={designations}
    />,
  );
}

async function typeQuery(text: string): Promise<HTMLInputElement> {
  const input = screen.getByRole<HTMLInputElement>("combobox");
  input.focus();
  fireEvent.input(input, { target: { value: text } });
  await screen.findAllByRole("option");
  return input;
}

function activeOption(input: HTMLElement): HTMLElement | null {
  const id = input.getAttribute("aria-activedescendant");
  return id === null ? null : document.getElementById(id);
}

const socialScience: DesignationList = {
  slug: "core-gened/social-and-behavioral-science",
  category: "Core GenEd",
  value: "Social & Behavioral Science",
  courseCount: 691,
};

describe("SearchBox catalog designation lists", () => {
  beforeEach(() => {
    clearSuggestionCache();
  });

  it("shows every list the API found, and picking one keeps the page's filters", async () => {
    const breadth = ["humanities", "literature", "social", "natural"].map(
      (value): DesignationList => ({
        slug: `breadth/${value}`,
        category: "Breadth",
        value,
        courseCount: 104,
      }),
    );
    const { rerender } = renderBox(
      api([], [], [], breadth, true),
      "header",
      true,
    );
    await typeQuery("breadth");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(
      screen.getByRole("option", { name: "Breadth: humanities 104 courses" }),
    ).toHaveAttribute("href", "/search?designation=breadth%2Fhumanities");

    rerender(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={searchBoxLabels}
        client={api([], [], [], breadth, true)}
        designations
        keep={[
          ["level", "100"],
          ["designation", "breadth/literature"],
          ["designation", "ethnic-st/ethnic-studies"],
        ]}
      />,
    );
    // No count: the page's own filters would change it.
    expect(
      screen.getByRole("option", { name: "Breadth: humanities" }),
    ).toHaveAttribute(
      "href",
      "/search?level=100&designation=ethnic-st%2Fethnic-studies&designation=breadth%2Fhumanities",
    );
  });

  it("offers several tags the words name as one list with all of them", async () => {
    const both = {
      slugs: ["comm-qr/communication-b", "breadth/humanities"],
      name: "Communication B and Breadth: Humanities",
      courseCount: 23,
    };
    renderBox(
      api([algorithmsWithGrades], [], [], [both], true),
      "header",
      true,
    );
    await typeQuery("comm b humanities");
    const option = screen.getByRole("option", {
      name: "Communication B and Breadth: Humanities 23 courses",
    });
    expect(screen.getAllByRole("option")[0]).toBe(option);
    expect(option).toHaveAttribute(
      "href",
      "/search?designation=comm-qr%2Fcommunication-b&designation=breadth%2Fhumanities",
    );
  });

  it("puts a list the words name outright first, above the courses", async () => {
    const client = api(
      [algorithmsWithGrades, linearAlgebra],
      [],
      [renault],
      [socialScience],
      true,
    );
    renderBox(client, "header", true);
    const input = await typeQuery("gen ed social");
    expect(client.askedForDesignations).toEqual([true]);
    const option = screen.getByRole("option", {
      name: "Core GenEd: Social & Behavioral Science 691 courses",
    });
    expect(option).toHaveAttribute(
      "href",
      "/search?designation=core-gened%2Fsocial-and-behavioral-science",
    );
    expect(
      screen.getByRole("group", { name: "Lists from the course catalog" }),
    ).toContainElement(option);
    // The first option drawn and the first the arrows reach. The courses
    // after it are plain rows, so none looks like one of the list's.
    const drawn = screen.getAllByRole("option");
    expect(drawn[0]).toBe(option);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeOption(input)).toBe(option);
    expect(option).toHaveAttribute("aria-selected", "true");
    expect(option).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeOption(input)).toBe(drawn[1]);
    expect(document.querySelector(".search-box-live")).toBeNull();
    expect(screen.getByText("Other matches")).toBeVisible();
  });

  it("keeps a list after the courses when a word only partly matches", async () => {
    const client = api([linearAlgebra], [], [renault], [socialScience]);
    renderBox(client, "header", true);
    const input = await typeQuery("gen ed soc");
    const option = screen.getByRole("option", {
      name: "Core GenEd: Social & Behavioral Science 691 courses",
    });
    const drawn = screen.getAllByRole("option");
    expect(drawn.at(-1)).toBe(option);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(activeOption(input)).toBe(option);
  });

  it("opens the list on Enter", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    try {
      renderBox(api([], [], [], [socialScience]), "header", true);
      const input = await typeQuery("gen ed social");
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "Enter", cancelable: true });
      expect(assign).toHaveBeenCalledWith(
        "/search?designation=core-gened%2Fsocial-and-behavioral-science",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("says one course in the singular", async () => {
    renderBox(
      api([], [], [], [{ ...socialScience, courseCount: 1 }]),
      "header",
      true,
    );
    await typeQuery("gen ed social");
    expect(
      screen.getByRole("option", {
        name: "Core GenEd: Social & Behavioral Science 1 course",
      }),
    ).toBeVisible();
  });

  it("counts in the page's language and marks the catalog's English value", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={compSciNames}
        labels={{
          ...searchBoxLabels,
          designationName: "{category} · {value}",
          designationTexts: {
            ...searchBoxLabels.designationTexts,
            genEd: "Educación general",
          },
          designationLocale: "de",
        }}
        client={api([], [], [], [{ ...socialScience, courseCount: 12345 }])}
        designations
      />,
    );
    await typeQuery("gen ed social");
    const option = screen.getByRole("option", {
      name: "Educación general · Social & Behavioral Science 12.345 courses",
    });
    const english = option.querySelector('[lang="en"]');
    expect(english?.textContent).toBe("Social & Behavioral Science");
  });

  it("neither asks for nor shows lists without the flag", async () => {
    const client = api([linearAlgebra], [], [], [socialScience]);
    renderBox(client);
    await typeQuery("gen ed social");
    expect(client.askedForDesignations).toEqual([false]);
    expect(
      screen.queryByRole("group", { name: "Lists from the course catalog" }),
    ).toBeNull();
  });
});

describe("SearchBox keyboard and ARIA", () => {
  beforeEach(() => {
    clearSuggestionCache();
  });

  it("is a list autocomplete combobox that controls its listbox", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra]));
    const input = screen.getByRole("combobox", { name: "Search courses" });
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-expanded", "false");
    await typeQuery("alg");
    expect(input).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
  });

  it("moves through the options in the order they are drawn, wrapping through the input", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra], [compSci], [renault]));
    const input = await typeQuery("re");
    const drawn = screen.getAllByRole("option");
    const seen = drawn.map(() => {
      fireEvent.keyDown(input, { key: "ArrowDown" });
      return activeOption(input);
    });
    expect(seen).toEqual(drawn);
    // One more goes back to the text; Up from the text goes to the last.
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).not.toHaveAttribute("aria-activedescendant");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(activeOption(input)).toBe(drawn.at(-1));
    expect(document.activeElement).toBe(input);
  });

  it("marks only the active option selected", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const selected = screen
      .getAllByRole("option")
      .filter((option) => option.getAttribute("aria-selected") === "true");
    expect(selected).toEqual([activeOption(input)]);
  });

  it("keeps the options out of the tab order", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra], [compSci]));
    await typeQuery("alg");
    const listbox = screen.getByRole("listbox");
    const tabbable = [
      ...listbox.querySelectorAll<HTMLElement>("a, button, input"),
    ].filter((el) => el.tabIndex >= 0);
    expect(tabbable).toEqual([]);
  });

  it("puts only options and groups in the listbox", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra], [compSci]));
    await typeQuery("alg");
    const listbox = screen.getByRole("listbox");
    const exposedButtons = [...listbox.querySelectorAll("button")].filter(
      (button) => button.closest("[aria-hidden='true']") === null,
    );
    expect(exposedButtons).toEqual([]);
    expect(listbox.querySelector("[role='status']")).toBeNull();
  });

  it("names course options by their code, title and last term, not the drawing", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra]));
    await typeQuery("alg");
    // The preview card: code and title first, then its totals; no bars.
    expect(
      await screen.findByRole("option", {
        name: "COMP SCI 577 Introduction to Algorithms All time 100 grades Fall 2025",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", {
        name: "Elementary Matrix and Linear Algebra MATH 340 Fall 2025",
      }),
    ).toHaveAttribute("lang", "en");
  });

  it("names subject and instructor options and marks their text as English", async () => {
    renderBox(api([], [compSci], [renault]));
    await typeQuery("comp");
    const subject = screen.getByRole("option", {
      name: "Computer Sciences COMP SCI",
    });
    const instructor = screen.getByRole("option", { name: "MARC RENAULT" });
    expect(subject).toHaveAttribute("lang", "en");
    expect(instructor).toHaveAttribute("lang", "en");
    expect(screen.getByRole("group", { name: "Subjects" })).toContainElement(
      subject,
    );
    expect(screen.getByRole("group", { name: "Instructors" })).toContainElement(
      instructor,
    );
  });

  it("opens the active option on Enter and searches when none is active", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    try {
      renderBox(api([algorithmsWithGrades, linearAlgebra]));
      const input = await typeQuery("alg");
      const enter = () =>
        fireEvent.keyDown(input, { key: "Enter", cancelable: true });
      // No active option: the form submits, as a search.
      expect(enter()).toBe(true);
      expect(assign).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(enter()).toBe(false);
      expect(assign).toHaveBeenCalledWith(
        "/courses/gmup/elementary-matrix-and-linear-algebra",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("closes on the first Escape and clears the text on the second", async () => {
    renderBox(api([algorithmsWithGrades]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(fireEvent.keyDown(input, { key: "Escape", cancelable: true })).toBe(
      false,
    );
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    expect(input.value).toBe("alg");
    expect(fireEvent.keyDown(input, { key: "Escape", cancelable: true })).toBe(
      false,
    );
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    // With nothing left to close or clear, Escape is the page's (a dialog's).
    expect(fireEvent.keyDown(input, { key: "Escape", cancelable: true })).toBe(
      true,
    );
  });

  it("reopens the list on Down after Escape", async () => {
    renderBox(api([algorithmsWithGrades]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveAttribute("aria-expanded", "false");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    await vi.waitFor(() => {
      expect(input).toHaveAttribute("aria-expanded", "true");
    });
  });

  it("leaves Home, End and the side arrows to the text", async () => {
    renderBox(api([algorithmsWithGrades]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    for (const key of ["Home", "End", "ArrowLeft", "ArrowRight"]) {
      expect(fireEvent.keyDown(input, { key, cancelable: true })).toBe(true);
    }
  });

  it("closes the list on Tab and Shift+Tab without choosing an option", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    try {
      renderBox(api([algorithmsWithGrades]));
      for (const shiftKey of [false, true]) {
        const input = await typeQuery(shiftKey ? "algo" : "alg");
        fireEvent.keyDown(input, { key: "ArrowDown" });
        // Tab is never prevented: focus moves on as usual.
        expect(
          fireEvent.keyDown(input, { key: "Tab", shiftKey, cancelable: true }),
        ).toBe(true);
        expect(input).toHaveAttribute("aria-expanded", "false");
        expect(input).not.toHaveAttribute("aria-activedescendant");
      }
      expect(assign).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("follows the mouse so one option is highlighted, without moving the preview", async () => {
    renderBox(api([algorithmsWithGrades, linearAlgebra]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const other = screen.getByRole("option", {
      name: "Elementary Matrix and Linear Algebra MATH 340 Fall 2025",
    });
    fireEvent.pointerMove(other, { pointerType: "mouse" });
    expect(activeOption(input)).toBe(other);
    const selected = screen
      .getAllByRole("option")
      .filter((option) => option.getAttribute("aria-selected") === "true");
    expect(selected).toEqual([other]);
    // The preview card still shows the top match.
    expect(
      screen.getByRole("option", {
        name: /^COMP SCI 577 Introduction to Algorithms/,
      }),
    ).toBeInTheDocument();
  });

  it("does not search while an input method is composing", async () => {
    const client = api([algorithmsWithGrades]);
    renderBox(client);
    const input = screen.getByRole<HTMLInputElement>("combobox");
    input.focus();
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: "j" }, isComposing: true });
    fireEvent.input(input, { target: { value: "ji s" }, isComposing: true });
    // Enter picks the candidate: it must not open or submit anything.
    expect(
      fireEvent.keyDown(input, {
        key: "Enter",
        isComposing: true,
        cancelable: true,
      }),
    ).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(client.queries).toEqual([]);
    expect(input).toHaveAttribute("aria-expanded", "false");
    fireEvent.input(input, { target: { value: "计算" }, isComposing: true });
    fireEvent.compositionEnd(input, { data: "计算" });
    await vi.waitFor(() => {
      expect(client.queries).toEqual(["计算"]);
    });
  });

  it("ignores arrow keys and Escape while composing", async () => {
    renderBox(api([algorithmsWithGrades]));
    const input = await typeQuery("alg");
    fireEvent.keyDown(input, { key: "ArrowDown", isComposing: true });
    expect(input).not.toHaveAttribute("aria-activedescendant");
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("announces the count once typing settles, and when nothing matches", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const client = api([algorithmsWithGrades, linearAlgebra]);
      renderBox(client);
      const status = screen.getByRole("status");
      const input = screen.getByRole<HTMLInputElement>("combobox");
      input.focus();
      fireEvent.input(input, { target: { value: "alg" } });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120);
      });
      expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
      // Not yet: a fast typist would hear a count per letter.
      expect(status).toHaveTextContent("");
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      expect(status).toHaveTextContent("2 suggestions available");
    } finally {
      vi.useRealTimers();
    }
  });

  it("announces no results through the same live region, outside any listbox", async () => {
    renderBox(api([]));
    const status = screen.getByRole("status");
    const input = screen.getByRole<HTMLInputElement>("combobox");
    input.focus();
    fireEvent.input(input, { target: { value: "zzzz" } });
    await vi.waitFor(() => {
      expect(status).toHaveTextContent("No results found.");
    });
    expect(screen.getAllByRole("status")).toEqual([status]);
    // Nothing to choose: the combobox says so instead of pointing at an
    // empty listbox.
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("returns focus to the input when the hero's Back is pressed from the keyboard", async () => {
    renderBox(api([algorithmsWithGrades]), "hero");
    const input = screen.getByRole<HTMLInputElement>("combobox");
    fireEvent.click(input);
    fireEvent.input(input, { target: { value: "alg" } });
    await screen.findAllByRole("option");
    const back = screen.getByRole("button", { name: "Back" });
    back.focus();
    // A keyboard press is a click with no pointer detail.
    fireEvent.click(back, { detail: 0 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
