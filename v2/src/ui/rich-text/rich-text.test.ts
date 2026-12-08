import { describe, expect, it } from "vitest";
import { richParts } from "./rich-text.ts";

describe("richParts", () => {
  it("splits numbered tags out of a sentence", () => {
    expect(richParts("This project is <0>open source</0>. Thanks.")).toEqual([
      { kind: "text", text: "This project is " },
      { kind: "link", index: 0, text: "open source" },
      { kind: "text", text: ". Thanks." },
    ]);
  });

  it("leaves plain text alone", () => {
    expect(richParts("Plain")).toEqual([{ kind: "text", text: "Plain" }]);
  });
});
