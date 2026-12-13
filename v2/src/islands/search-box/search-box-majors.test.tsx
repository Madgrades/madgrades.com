// @vitest-environment jsdom
// The search box's majors group (Labs, `majors`): where it goes in the list
// and the arrows' order, and that it's asked for only with the flag.
import { beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/preact";
import type { BrowserApi, LabsGroups } from "../../api/browser/browser-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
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
    },
    {
      slug: "computer-sciences-ba",
      name: "Computer Sciences, BA",
      degree: "BA",
      school: "",
      page: undefined,
    },
  ],
  lead,
});

/** Answers every query with these suggestions and records what it asked. */
function api(
  courses: readonly CourseSuggestion[],
  majors: MajorMatches | undefined,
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
        designations: [],
        majors,
      });
    },
    searchCourses: () => Promise.resolve(courses),
    searchInstructors: () => Promise.resolve([]),
    searchSubjects: () => Promise.resolve([]),
  };
}

function renderBox(client: BrowserApi, majors: boolean) {
  return render(
    <SearchBox
      variant="header"
      subjectNamesUrl={compSciNames}
      labels={searchBoxLabels}
      client={client}
      majors={majors}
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
