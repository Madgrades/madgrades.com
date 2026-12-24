// @vitest-environment jsdom
// The search box's majors group (Labs, `majors`): where it goes in the list
// and the arrows' order, and that it's asked for only with the flag.
import { beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/preact";
import type { BrowserApi, LabsGroups } from "../../api/browser/browser-api.ts";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import type { DesignationList } from "../../domain/course/course-tags.ts";
import type { MajorMatches } from "../../domain/program/major.ts";
import {
  algorithmsWithGrades,
  compSciNames,
  searchBoxLabels,
} from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";
import { clearSuggestionCache } from "./suggestions.ts";

const computerSciences = (lead: boolean): MajorMatches => ({
  majors: [
    {
      slug: "computer-sciences-bs",
      name: "Computer Sciences, BS",
      degree: "BS",
      school: "College of Letters & Science",
      page: undefined,
      notes: catalogNotes("", ""),
    },
    {
      slug: "computer-sciences-ba",
      name: "Computer Sciences, BA",
      degree: "BA",
      school: "",
      page: undefined,
      notes: catalogNotes("", ""),
    },
  ],
  lead,
});

/** Answers every query with these suggestions and records what it asked. */
function api(
  courses: readonly CourseSuggestion[],
  majors: MajorMatches | undefined,
  designations: readonly DesignationList[] = [],
  designationsLead = false,
): BrowserApi & { readonly asked: (LabsGroups | undefined)[] } {
  const asked: (LabsGroups | undefined)[] = [];
  return {
    asked,
    suggest: (_query, _signal, _limit, _range, groups) => {
      asked.push(groups);
      return Promise.resolve({
        courses,
        subjects: [],
        instructors: [],
        designations,
        designationsLead,
        majors,
      });
    },
    searchCourses: () => Promise.resolve(courses),
    searchInstructors: () => Promise.resolve([]),
    searchSubjects: () => Promise.resolve([]),
  };
}

function renderBox(client: BrowserApi, majors: boolean, designations = false) {
  return render(
    <SearchBox
      variant="header"
      subjectNamesUrl={compSciNames}
      labels={searchBoxLabels}
      client={client}
      majors={majors}
      designations={designations}
    />,
  );
}

const socialScience: DesignationList = {
  slug: "core-gened/social-and-behavioral-science",
  category: "Core GenEd",
  value: "Social & Behavioral Science",
  courseCount: 691,
};

/** The options as drawn, by their links, and that the arrows go the same way. */
function drawnInArrowOrder(input: HTMLElement): (string | null)[] {
  const drawn = screen.getAllByRole("option");
  for (const option of drawn) {
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeOption(input)).toBe(option);
  }
  return drawn.map((option) => option.getAttribute("href"));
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

describe("SearchBox majors", () => {
  beforeEach(() => {
    clearSuggestionCache();
  });

  it("puts majors the words name outright first, above the courses", async () => {
    const client = api([algorithmsWithGrades], computerSciences(true));
    renderBox(client, true);
    const input = await typeQuery("bs comp sci");
    expect(client.asked).toEqual([{ designations: false, majors: true }]);
    const option = screen.getByRole("option", {
      name: "Computer Sciences, BS College of Letters & Science",
    });
    expect(option).toHaveAttribute("href", "/majors/computer-sciences-bs");
    expect(option).toHaveAttribute("lang", "en");
    expect(screen.getByRole("group", { name: "Majors" })).toContainElement(
      option,
    );
    const drawn = screen.getAllByRole("option");
    expect(drawn[0]).toBe(option);
    expect(drawn[1]).toHaveAccessibleName("Computer Sciences, BA");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeOption(input)).toBe(option);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeOption(input)).toBe(drawn[2]);
    expect(drawn[2]).toHaveClass("search-box-live");
  });

  it("keeps majors after the courses otherwise", async () => {
    const client = api([algorithmsWithGrades], computerSciences(false));
    renderBox(client, true);
    const input = await typeQuery("comp sci");
    const drawn = screen.getAllByRole("option");
    expect(drawn[0]).toHaveClass("search-box-live");
    expect(drawn.at(-1)).toHaveAttribute(
      "href",
      "/majors/computer-sciences-ba",
    );
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(activeOption(input)).toBe(drawn.at(-1));
  });

  it("puts leading majors before leading lists, and the arrows follow", async () => {
    renderBox(
      api(
        [algorithmsWithGrades],
        computerSciences(true),
        [socialScience],
        true,
      ),
      true,
      true,
    );
    // The words name the list and the major outright.
    const input = await typeQuery("gen ed social");
    const hrefs = drawnInArrowOrder(input);
    expect(hrefs.slice(0, 3)).toEqual([
      "/majors/computer-sciences-bs",
      "/majors/computer-sciences-ba",
      "/search?designation=core-gened%2Fsocial-and-behavioral-science",
    ]);
  });

  it("keeps lists last after majors that lead", async () => {
    renderBox(
      api([algorithmsWithGrades], computerSciences(true), [socialScience]),
      true,
      true,
    );
    const input = await typeQuery("gen ed soc");
    const hrefs = drawnInArrowOrder(input);
    expect(hrefs[0]).toBe("/majors/computer-sciences-bs");
    expect(hrefs.at(-1)).toBe(
      "/search?designation=core-gened%2Fsocial-and-behavioral-science",
    );
  });

  it("puts majors before lists when neither leads", async () => {
    renderBox(
      api([algorithmsWithGrades], computerSciences(false), [socialScience]),
      true,
      true,
    );
    const input = await typeQuery("gen ed soc");
    const hrefs = drawnInArrowOrder(input);
    expect(hrefs.slice(-3)).toEqual([
      "/majors/computer-sciences-bs",
      "/majors/computer-sciences-ba",
      "/search?designation=core-gened%2Fsocial-and-behavioral-science",
    ]);
  });

  it("opens the major on Enter", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    try {
      renderBox(api([], computerSciences(true)), true);
      const input = await typeQuery("bs comp sci");
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "Enter", cancelable: true });
      expect(assign).toHaveBeenCalledWith("/majors/computer-sciences-bs");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("neither asks for nor shows majors without the flag", async () => {
    const client = api([algorithmsWithGrades], computerSciences(true));
    renderBox(client, false);
    await typeQuery("bs comp sci");
    expect(client.asked).toEqual([{ designations: false, majors: false }]);
    expect(screen.queryByRole("group", { name: "Majors" })).toBeNull();
  });
});
