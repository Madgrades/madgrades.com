import { describe, expect, it } from "vitest";
import { movedSubjectUrl } from "./subject-url.ts";

const compSci = {
  code: "266",
  name: "Computer Sciences",
  abbreviation: "COMP SCI",
};

const retired = {
  code: "124",
  name: "",
  abbreviation: "AG LIB",
};

describe("movedSubjectUrl", () => {
  it("stays put at the canonical path with a slug", () => {
    expect(
      movedSubjectUrl(
        { segment: "266", label: "computer-sciences", search: "" },
        compSci,
      ),
    ).toBeUndefined();
    expect(
      movedSubjectUrl(
        { segment: "124", label: "ag-lib", search: "" },
        retired,
      ),
    ).toBeUndefined();
  });

  it("redirects bare /subjects/<code> to the canonical slug, preserving query strings", () => {
    expect(
      movedSubjectUrl({ segment: "266", label: "", search: "" }, compSci),
    ).toBe("/subjects/266/computer-sciences");
    expect(
      movedSubjectUrl(
        { segment: "266", label: "", search: "?levels=200&term=1272" },
        compSci,
      ),
    ).toBe("/subjects/266/computer-sciences?levels=200&term=1272");
    expect(
      movedSubjectUrl({ segment: "124", label: "", search: "" }, retired),
    ).toBe("/subjects/124/ag-lib");
  });

  it("redirects stale or extra slugs to the canonical path, preserving query strings", () => {
    expect(
      movedSubjectUrl(
        { segment: "266", label: "old-name", search: "?levels=500" },
        compSci,
      ),
    ).toBe("/subjects/266/computer-sciences?levels=500");
    expect(
      movedSubjectUrl(
        { segment: "266", label: "computer-sciences/extra", search: "" },
        compSci,
      ),
    ).toBe("/subjects/266/computer-sciences");
  });

  it("does not loop when both name and abbreviation produce no label", () => {
    const nameless = { code: "999", name: "", abbreviation: "" };
    expect(
      movedSubjectUrl({ segment: "999", label: "", search: "" }, nameless),
    ).toBeUndefined();
    expect(
      movedSubjectUrl(
        { segment: "999", label: "stale", search: "?term=1272" },
        nameless,
      ),
    ).toBe("/subjects/999?term=1272");
  });
});
