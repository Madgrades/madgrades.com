import { describe, expect, it } from "vitest";
import type { SuggestResult } from "../../../domain/course/course.ts";
import {
  suggestionsWithDesignations,
  wantsDesignations,
} from "./designation-suggestions.ts";

const result: SuggestResult = {
  courses: [],
  subjects: [],
  instructors: [],
  designations: [
    {
      slug: "core-gened/social-and-behavioral-science",
      category: "Core GenEd",
      value: "Social & Behavioral Science",
      courseCount: 691,
    },
  ],
};

describe("wantsDesignations", () => {
  it("follows the box's ask alone, since the answer is cached by URL", () => {
    expect(wantsDesignations(new URLSearchParams("query=gen+ed&lists=1"))).toBe(
      true,
    );
    expect(wantsDesignations(new URLSearchParams("query=gen+ed"))).toBe(false);
    expect(wantsDesignations(new URLSearchParams("lists=yes"))).toBe(false);
  });
});

describe("suggestionsWithDesignations", () => {
  it("keeps the API's designations beside the other groups when wanted", () => {
    expect(suggestionsWithDesignations(result, true)).toBe(result);
  });

  it("drops them otherwise and keeps everything else", () => {
    expect(suggestionsWithDesignations(result, false)).toEqual({
      ...result,
      designations: [],
    });
  });
});
