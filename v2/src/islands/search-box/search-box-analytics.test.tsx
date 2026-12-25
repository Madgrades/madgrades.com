// @vitest-environment jsdom
import { afterEach, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/preact";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import type { MajorMatches } from "../../domain/program/major.ts";
import type { DesignationList } from "../../domain/course/course-tags.ts";
import {
  algorithms,
  algorithmsWithGrades,
  fakeApi,
  noSubjectNames,
  searchBoxLabels,
} from "./search-box.fixtures.ts";
import { SearchBox } from "./search-box.tsx";
import { clearSuggestionCache } from "./suggestions.ts";

const analyticsEvent = vi.fn();

beforeEach(() => {
  clearSuggestionCache();
  analyticsEvent.mockReset();
  window.analyticsEvent = analyticsEvent;
});

afterEach(() => {
  delete window.analyticsEvent;
  vi.unstubAllGlobals();
});

/**
 * Courses, one subject and one instructor for every query, and any lists
 * and majors.
 */
function mixedApi(
  designations: readonly DesignationList[] = [],
  majors?: MajorMatches,
  designationsLead = false,
): BrowserApi {
  return {
    ...fakeApi([algorithms]),
    suggest: () =>
      Promise.resolve({
        courses: [algorithms],
        subjects: [
          {
            code: "266",
            name: "Computer Sciences",
            abbreviation: "COMP SCI",
            graded: 1,
            averageGraded: 1,
            gpa: undefined,
          },
        ],
        instructors: [
          {
            id: "1",
            code: "abc",
            name: "Ada Lovelace",
            graded: 1,
            averageGraded: 1,
            gpa: undefined,
          },
        ],
        designations,
        designationsLead,
        majors,
      }),
  };
}

describe("SearchBox analytics", () => {
  it("sends search_submit once when the form goes to the results page", () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([])}
      />,
    );
    fireEvent.submit(screen.getByRole("search"));
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("search_submit", {
      search_box: "header",
      search_target: "results",
    });
  });

  it("sends search_submit for Enter going straight to a sure match", async () => {
    vi.stubGlobal("location", { href: "http://localhost/", assign: vi.fn() });
    render(
      <SearchBox
        variant="hero"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={fakeApi([algorithmsWithGrades])}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.input(input, { target: { value: "COMP SCI 577" } });
    await screen.findByRole("option", { name: /^COMP SCI 577/ });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("search_submit", {
      search_box: "hero",
      search_target: "top_match",
    });
  });

  it("sends suggestion_choose with the kind of each option clicked", async () => {
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={mixedApi()}
      />,
    );
    fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "comp" },
    });
    const course = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    const options = [
      [course, "course"],
      [screen.getByRole("option", { name: /Computer Sciences/ }), "subject"],
      [screen.getByRole("option", { name: /Ada Lovelace/ }), "instructor"],
    ] as const;
    for (const [option, kind] of options) {
      analyticsEvent.mockReset();
      // jsdom does not follow links; the click is all the box sees.
      fireEvent.click(option.firstElementChild ?? option);
      expect(analyticsEvent).toHaveBeenCalledOnce();
      expect(analyticsEvent).toHaveBeenCalledWith("suggestion_choose", {
        search_box: "header",
        suggestion_kind: kind,
      });
    }
  });

  it("names a catalog list's kind whether it leads or follows", async () => {
    const socialScience: DesignationList = {
      slug: "core-gened/social-and-behavioral-science",
      category: "Core GenEd",
      value: "Social & Behavioral Science",
      courseCount: 691,
    };
    for (const lead of [true, false]) {
      clearSuggestionCache();
      const { unmount } = render(
        <SearchBox
          variant="header"
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={mixedApi([socialScience], undefined, lead)}
          designations
        />,
      );
      fireEvent.input(screen.getByRole("combobox"), {
        target: { value: "gen ed social" },
      });
      const options = [
        [
          await screen.findByRole("option", { name: /^Core GenEd/ }),
          "designation",
        ],
        [
          screen.getByRole("option", { name: /Introduction to Algorithms/ }),
          "course",
        ],
        [screen.getByRole("option", { name: /Ada Lovelace/ }), "instructor"],
      ] as const;
      for (const [option, kind] of options) {
        analyticsEvent.mockReset();
        fireEvent.click(option.firstElementChild ?? option);
        expect(analyticsEvent).toHaveBeenCalledWith("suggestion_choose", {
          search_box: "header",
          suggestion_kind: kind,
        });
      }
      unmount();
    }
  });

  it("names a major's kind whether it leads or follows", async () => {
    for (const lead of [true, false]) {
      clearSuggestionCache();
      const { unmount } = render(
        <SearchBox
          variant="header"
          subjectNamesUrl={noSubjectNames}
          labels={searchBoxLabels}
          client={mixedApi([], {
            majors: [
              {
                slug: "computer-sciences-bs",
                name: "Computer Sciences, BS",
                degree: "BS",
                school: "",
                page: undefined,
                notes: catalogNotes("", ""),
              },
            ],
            lead,
          })}
          majors
        />,
      );
      fireEvent.input(screen.getByRole("combobox"), {
        target: { value: "bs comp sci" },
      });
      const options = [
        [
          await screen.findByRole("option", { name: "Computer Sciences, BS" }),
          "major",
        ],
        [
          screen.getByRole("option", { name: /Introduction to Algorithms/ }),
          "course",
        ],
        [screen.getByRole("option", { name: /Ada Lovelace/ }), "instructor"],
      ] as const;
      for (const [option, kind] of options) {
        analyticsEvent.mockReset();
        fireEvent.click(option.firstElementChild ?? option);
        expect(analyticsEvent).toHaveBeenCalledWith("suggestion_choose", {
          search_box: "header",
          suggestion_kind: kind,
        });
      }
      unmount();
    }
  });

  it("sends suggestion_choose for an option picked with the keyboard", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { href: "http://localhost/", assign });
    render(
      <SearchBox
        variant="header"
        subjectNamesUrl={noSubjectNames}
        labels={searchBoxLabels}
        client={mixedApi()}
      />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.input(input, { target: { value: "comp" } });
    await screen.findByRole("option", { name: /Ada Lovelace/ });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(assign).toHaveBeenCalledWith(
      expect.stringContaining("/instructors/"),
    );
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("suggestion_choose", {
      search_box: "header",
      suggestion_kind: "instructor",
    });
  });
});
