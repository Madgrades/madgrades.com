import { describe, expect, it } from "vitest";
import {
  carriedAssetAges,
  carryForSeconds,
  formatAssetAges,
  parseAssetAges,
} from "./carried-assets.ts";

const now = 1_800_000_000;

describe("carriedAssetAges", () => {
  it("keeps the previous build's files that this build lacks", () => {
    const ages = carriedAssetAges(
      ["client.new.js", "shared.same.js"],
      ["client.old.js", "shared.same.js"],
      [
        { name: "client.old.js", builtAt: now - 60 },
        { name: "shared.same.js", builtAt: now - 60 },
      ],
      now,
    );
    expect(ages).toEqual([
      { name: "client.new.js", builtAt: now },
      { name: "shared.same.js", builtAt: now },
      { name: "client.old.js", builtAt: now - 60 },
    ]);
  });

  it("drops files older than a week and files the previous image lacks", () => {
    const ages = carriedAssetAges(
      ["a.js"],
      ["old.js", "recent.js"],
      [
        { name: "old.js", builtAt: now - carryForSeconds },
        { name: "recent.js", builtAt: now - carryForSeconds + 1 },
        { name: "gone.js", builtAt: now },
      ],
      now,
    );
    expect(ages.map((age) => age.name)).toEqual(["a.js", "recent.js"]);
  });

  it("counts an image without an ages file as built now", () => {
    expect(carriedAssetAges(["a.js"], ["b.js"], undefined, now)).toEqual([
      { name: "a.js", builtAt: now },
      { name: "b.js", builtAt: now },
    ]);
  });
});

describe("asset ages file", () => {
  it("round trips and rejects bad lines", () => {
    const ages = [
      { name: "a.js", builtAt: now },
      { name: "b.js", builtAt: now - 5 },
    ];
    expect(parseAssetAges(formatAssetAges(ages))).toEqual(ages);
    expect(() => parseAssetAges("soon\ta.js\n")).toThrow();
  });
});
