import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Labels wrap to two lines, never truncate (docs/DESIGN.md, Copy). A cut
// label hides the words that tell two choices apart, so new styles may not
// end text with an ellipsis. The files below are the exceptions, each for
// text that is not a label.
const allowed: Record<string, string> = {
  "islands/option-select/option-select.css":
    "the picker's text input, which can't wrap",
  "ui/share-button/share-drawer.css": "the shared page's URL",
  "islands/search-box/search-box-open.css":
    "search suggestion titles until #873 lands",
};

it("no label is cut off with an ellipsis", () => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const cut = readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter((file) => /\.(css|astro|tsx?)$/.test(file))
    .filter((file) => !/\.test\.tsx?$/.test(file) && !(file in allowed))
    .filter((file) =>
      /text-overflow:\s*ellipsis/.test(readFileSync(root + file, "utf8")),
    );
  expect(cut, "Let the label wrap instead (docs/DESIGN.md)").toEqual([]);
});
