import { describe, expect, it } from "vitest";
import { suggestPath } from "./browser-api.ts";

describe("suggestPath", () => {
  it("asks for each Labs group on a URL of its own", () => {
    expect(suggestPath("gen ed")).toBe("/suggest?query=gen+ed");
    expect(
      suggestPath("gen ed", undefined, "5y", {
        designations: true,
        majors: false,
      }),
    ).toBe("/suggest?query=gen+ed&range=5y&lists=1");
    expect(
      suggestPath("comp sci", undefined, undefined, {
        designations: true,
        majors: true,
      }),
    ).toBe("/suggest?query=comp+sci&lists=1&majors=1");
  });
});
