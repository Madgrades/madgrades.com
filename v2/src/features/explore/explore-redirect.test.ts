import { describe, expect, it } from "vitest";
import { exploreRedirectPath } from "./explore-redirect.ts";

describe("exploreRedirectPath", () => {
  it("redirects /explore and /explore/course(s) to /search preserving subjects, instructors and page", () => {
    expect(exploreRedirectPath(undefined, new URLSearchParams())).toBe(
      "/search",
    );
    expect(
      exploreRedirectPath(
        "course",
        new URLSearchParams(
          "subjects[0]=266&instructors[0]=6043085&sort=gpa&min_gpa_total=500&page=2",
        ),
      ),
    ).toBe("/search?subjects=266&instructors=0006043085&page=2");
    expect(exploreRedirectPath("courses", new URLSearchParams("page=1"))).toBe(
      "/search",
    );
  });

  it("redirects /explore/subject(s) to /subjects", () => {
    expect(
      exploreRedirectPath("subject", new URLSearchParams("sort=gpa")),
    ).toBe("/subjects");
    expect(exploreRedirectPath("subjects", new URLSearchParams())).toBe(
      "/subjects",
    );
  });

  it("redirects /explore/instructor(s) to /instructors preserving subjects, instructors and page", () => {
    expect(
      exploreRedirectPath(
        "instructor",
        new URLSearchParams("subjects=600&sort=gpa&page=3"),
      ),
    ).toBe("/instructors?subjects=600&page=3");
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

  it("returns undefined for unknown explore segments", () => {
    expect(
      exploreRedirectPath("unknown", new URLSearchParams()),
    ).toBeUndefined();
  });
});
