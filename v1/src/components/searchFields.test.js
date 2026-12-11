import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Chrome on Android shows saved passwords, addresses and cards over any
// text field that is not type="search", and ignores autocomplete="off" for
// them (#684). So every field a visitor types a search or lookup into is a
// search field. Semantic UI's Search and searchable Dropdown already set
// autocomplete="off" on their inputs; a plain Input must say it.

const src = join(import.meta.dirname, "..");

function jsxFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsxFiles(path);
    return entry.name.endsWith(".jsx") ? [path] : [];
  });
}

/** The opening tag of each element named `tag`, props included. */
function openingTags(source, tag) {
  const tags = [];
  const start = new RegExp(`<${tag}\\b`, "g");
  for (const match of source.matchAll(start)) {
    let depth = 0;
    let i = match.index + match[0].length;
    for (; i < source.length; i++) {
      const c = source[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    tags.push(source.slice(match.index, i + 1));
  }
  return tags;
}

/** Every Semantic UI text field a visitor can type into, by file. */
function textFields() {
  return jsxFiles(src).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    const name = file.slice(src.length + 1);
    const fromSemantic = (tag) =>
      new RegExp(
        `import\\s*\\{[^}]*\\b${tag}\\b[^}]*\\}\\s*from\\s*["']semantic-ui-react["']`,
      ).test(source)
        ? openingTags(source, tag)
        : [];
    return [
      ...fromSemantic("Search"),
      ...fromSemantic("Input"),
      ...fromSemantic("Dropdown").filter((tag) =>
        /\ssearch(?:[\s=/>])/.test(tag),
      ),
    ].map((tag) => ({ name, tag }));
  });
}

test("finds the search box, the query field and the searchable selects", () => {
  const names = new Set(textFields().map((field) => field.name));
  for (const name of [
    "components/SearchBox.jsx",
    "components/CourseFilterForm.jsx",
    "components/EntitySelect.jsx",
    "components/CourseChartViewer.jsx",
    "containers/TermSelect.jsx",
  ]) {
    assert.ok(names.has(name), name);
  }
});

test("every search or lookup field is type=search", () => {
  for (const { name, tag } of textFields()) {
    assert.match(tag, /type(?:=|: )"search"/, `${name}: ${tag}`);
  }
});

test("a plain Input also turns autocomplete off", () => {
  for (const { name, tag } of textFields()) {
    if (tag.startsWith("<Input")) {
      assert.match(tag, /autoComplete="off"/, `${name}: ${tag}`);
    }
  }
});
