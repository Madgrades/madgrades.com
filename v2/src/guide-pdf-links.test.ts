import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// The Guide replaced https://guide.wisc.edu/pdf/courses.pdf and undergrad.pdf
// with each edition and no longer serves them, and madgrades-pdf-archive's
// manifest records only the folder they were published in. So no page links
// a Guide PDF by its own URL: the archived copy (guide-archive.ts) is the
// link. Anything after the folder but a quote, bracket or white space, such
// as a file's name or a `${file}` placeholder, is one.
const folder = "guide.wisc.edu/pdf/";

/** Each place in `text` that names more than the folder. */
function pastTheFolder(text: string): string[] {
  const found: string[] = [];
  for (
    let at = text.indexOf(folder);
    at >= 0;
    at = text.indexOf(folder, at + 1)
  ) {
    const next = text.charAt(at + folder.length);
    if (next !== "" && !/[\s"'`)\]>]/.test(next)) {
      found.push(text.slice(at, at + folder.length + 30));
    }
  }
  return found;
}

const root = fileURLToPath(new URL("..", import.meta.url));
// Generated code (src/gen) comes from the API's protos and isn't committed.
const skipped = new Set(["node_modules", "dist", "gen", ".astro"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return skipped.has(name) ? [] : files(path);
    }
    return /\.(astro|[cm]?[jt]sx?|css|md|json|ya?ml|html|po)$/.test(name)
      ? [path]
      : [];
  });
}

it("links no Guide PDF by its own URL", () => {
  const self = fileURLToPath(import.meta.url);
  const found = ["src", "e2e", "scripts", "public", "docs", "../docs"]
    .map((dir) => join(root, dir))
    .filter((dir) => statSync(dir, { throwIfNoEntry: false })?.isDirectory())
    .flatMap(files)
    .filter((path) => path !== self)
    .flatMap((path) =>
      pastTheFolder(readFileSync(path, "utf8")).map(
        (url) => `${path.slice(root.length)}: ${url}`,
      ),
    );
  expect(found, "Link the archived copy instead (guide-archive.ts)").toEqual(
    [],
  );
});

it("finds a file or a placeholder past the folder, not the folder alone", () => {
  expect(pastTheFolder('"https://guide.wisc.edu/pdf/"')).toEqual([]);
  expect(pastTheFolder("https://guide.wisc.edu/pdf/courses.pdf")).toEqual([
    "guide.wisc.edu/pdf/courses.pdf",
  ]);
  expect(pastTheFolder("`https://guide.wisc.edu/pdf/${file}`")).toEqual([
    "guide.wisc.edu/pdf/${file}`",
  ]);
});
