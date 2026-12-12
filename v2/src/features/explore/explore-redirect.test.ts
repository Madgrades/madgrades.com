import { describe, expect, it } from "vitest";
import { exploreRedirectPath } from "./explore-redirect.ts";

describe("exploreRedirectPath", () => {
  it("redirects /explore and /explore/course(s) without filters to the sortable subjects list", () => {
    expect(exploreRedirectPath(undefined, new URLSearchParams())).toBe(
      "/subjects",
    );
    expect(exploreRedirectPath("courses", new URLSearchParams("page=1"))).toBe(
      "/subjects",
    );
  });

  it("redirects a course explore with filters to /search keeping them", () => {
    expect(
      exploreRedirectPath(
        "course",
        new URLSearchParams(
          "subjects[0]=266&instructors[0]=6043085&sort=gpa&min_gpa_total=500&page=2",
        ),
      ),
    ).toBe("/search?subjects=266&instructors=0006043085");
  });

  it("redirects /explore/subject(s) to /subjects, sorted by students for v1's grade total sort", () => {
    expect(
      exploreRedirectPath("subject", new URLSearchParams("sort=gpa")),
    ).toBe("/subjects");
    expect(
      exploreRedirectPath("subject", new URLSearchParams("sort=gpa_total")),
    ).toBe("/subjects?sort=students");
    expect(exploreRedirectPath("subjects", new URLSearchParams())).toBe(
      "/subjects",
    );
  });

  it("redirects /explore/instructor(s) to /instructors keeping subjects and instructors", () => {
    expect(
      exploreRedirectPath(
        "instructor",
        new URLSearchParams("subjects=600&sort=gpa&page=3"),
      ),
    ).toBe("/instructors?subjects=600");
    expect(
      exploreRedirectPath(
        "instructor",
        new URLSearchParams("page=1&subjects[0]=490&instructors[0]=3024902"),
      ),
    ).toBe("/instructors?subjects=490&instructors=0003024902");
    expect(exploreRedirectPath("instructors", new URLSearchParams())).toBe(
      "/instructors",
    );
  });

  it("drops v1's leaderboard sort, minimums and page, which v2 has no list for", () => {
    expect(
      exploreRedirectPath(
        undefined,
        new URLSearchParams(
          "minCountAvg=10&minGpaTotal=10&order=desc&page=3&sort=gpa",
        ),
      ),
    ).toBe("/subjects");
  });

  it("returns undefined for unknown explore segments", () => {
    expect(
      exploreRedirectPath("unknown", new URLSearchParams()),
    ).toBeUndefined();
  });
});
