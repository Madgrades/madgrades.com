import { describe, expect, it } from "vitest";
import { showsRequisites, type GuideRequisites } from "./guide-requisites.ts";

describe("showsRequisites", () => {
  const notInGuide: GuideRequisites = { kind: "not-in-guide" };
  it("says a missing course's requisites are unknown only when it's recent", () => {
    expect(showsRequisites(notInGuide, 1244, 1264)).toBe(true);
    expect(showsRequisites(notInGuide, 1242, 1264)).toBe(false);
    expect(showsRequisites(notInGuide, undefined, 1264)).toBe(false);
    expect(showsRequisites(notInGuide, 1264, undefined)).toBe(false);
  });
  it("always shows what the Guide prints", () => {
    expect(
      showsRequisites({ kind: "none", citation: undefined }, 1002, 1264),
    ).toBe(true);
  });
});
