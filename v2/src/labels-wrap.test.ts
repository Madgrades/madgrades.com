import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Labels wrap to two lines, never truncate (docs/DESIGN.md, Copy). A cut
// label hides the words that tell two choices apart, so styles may not end
// text with an ellipsis or clamp it to a number of lines. The files below
// may hold at most the count given, each for the reason given; a file under
// its count passes, so fixes elsewhere never conflict here.
const allowed: Record<string, readonly [number, string]> = {
  "islands/option-select/option-select.css": [
    1,
    "the picker's text input, which can't wrap",
  ],
  "ui/share-button/share-drawer.css": [
    3,
    "the shared URL; the page title subtitle is overlay code, left to its owner",
  ],
  "islands/search-box/search-box-open.css": [
    2,
    "search suggestion titles until #874 lands",
  ],
};

const truncation = /text-overflow:\s*ellipsis|textOverflow|line-clamp/g;

it("no label is cut off", () => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const over: string[] = [];
  for (const file of readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((name) => name.split("\\").join("/"))
    .filter((name) => /\.(css|astro|tsx?)$/.test(name))
    .filter((name) => !/\.test\.tsx?$/.test(name))) {
    const code = readFileSync(root + file, "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    const found = code.match(truncation)?.length ?? 0;
    if (found > (allowed[file]?.[0] ?? 0)) {
      over.push(`${file}: ${String(found)}`);
    }
  }
  expect(over, "Let the label wrap instead (docs/DESIGN.md)").toEqual([]);
});
