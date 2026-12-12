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
  it("needs both the box's ask and the visitor's flag", () => {
    const asked = new URLSearchParams("query=gen+ed&lists=1");
    const notAsked = new URLSearchParams("query=gen+ed");
    expect(wantsDesignations(asked, true)).toBe(true);
    expect(wantsDesignations(asked, false)).toBe(false);
    expect(wantsDesignations(notAsked, true)).toBe(false);
    expect(wantsDesignations(new URLSearchParams("lists=yes"), true)).toBe(
      false,
    );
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
