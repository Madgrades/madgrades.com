import { describe, expect, it } from "vitest";
import { suggestPath } from "./browser-api.ts";

describe("suggestPath", () => {
  it("asks for catalog designation lists on a URL of its own", () => {
    expect(suggestPath("gen ed")).toBe("/suggest?query=gen+ed");
    expect(suggestPath("gen ed", undefined, "5y", true)).toBe(
      "/suggest?query=gen+ed&range=5y&lists=1",
    );
  });
});
