import { describe, expect, it } from "vitest";
import { splitAroundSentinel, splitHighlight } from "./highlight-match.ts";

describe("splitHighlight", () => {
  it("highlights a matching last name case-insensitively", () => {
    expect(splitHighlight("MARC RENAULT", "renault")).toEqual([
      { text: "MARC ", match: false },
      { text: "RENAULT", match: true },
    ]);
  });

  it("highlights multiple matching words and preserves casing", () => {
    expect(splitHighlight("Marc Renault", "marc ren")).toEqual([
      { text: "Marc", match: true },
      { text: " ", match: false },
      { text: "Ren", match: true },
      { text: "ault", match: false },
    ]);
  });

  it("ignores single-character tokens when longer tokens are present", () => {
    expect(splitHighlight("MARC RENAULT", "a renault")).toEqual([
      { text: "MARC ", match: false },
      { text: "RENAULT", match: true },
    ]);
  });

  it("returns the whole text unmatched when nothing matches", () => {
    expect(splitHighlight("MARC RENAULT", "algorithms")).toEqual([
      { text: "MARC RENAULT", match: false },
    ]);
  });

  it("merges overlapping token matches cleanly", () => {
    expect(splitHighlight("SKRENTNY", "skrent rent")).toEqual([
      { text: "SKRENT", match: true },
      { text: "NY", match: false },
    ]);
  });
});

describe("splitAroundSentinel", () => {
  it("splits a localized template around the sentinel", () => {
    expect(
      splitAroundSentinel("Taught by \u0000 (2018 to 2024)", "\u0000"),
    ).toEqual(["Taught by ", " (2018 to 2024)"]);
  });
});
