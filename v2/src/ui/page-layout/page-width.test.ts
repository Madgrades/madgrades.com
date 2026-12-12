import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Every page is one of two widths, set by PageLayout's `width` prop
// (docs/DESIGN.md, "Page widths"). A page that caps its own `.container`
// drifts from the rest, as /about, /ai and /labs each did with a different
// width, so a max-width on a page's root fails here.
const srcDir = fileURLToPath(new URL("../../", import.meta.url));

const pages = readdirSync(srcDir, { recursive: true, encoding: "utf8" })
  .map((file) => file.split("\\").join("/"))
  .filter(
    (file) =>
      /^(features|pages)\/.*\.astro$/.test(file) && !file.includes(".test."),
  );

/** Selectors of the page's `.container` root that set a max-width. */
function cappedRoots(text: string): string[] {
  const roots = [
    ...text.matchAll(/class="container ([\w-]+)|"container",\s*"([\w-]+)"/g),
  ].map((match) => match[1] ?? match[2] ?? "");
  const style = text.slice(text.indexOf("<style"));
  return ["container", ...roots].filter((root) =>
    new RegExp(String.raw`(^|[\s,}])\.${root}\s*\{[^}]*\bmax-width\s*:`).test(
      style,
    ),
  );
}

/** Pages whose own cap is being removed in an open PR. */
const knownCaps: Readonly<Record<string, number>> = {
  // #830 drops it in the major page redesign.
  "features/majors/major-page/major-page.astro": 1,
};

describe("page widths", () => {
  it("no page sets its own column width", () => {
    const over = pages.flatMap((file) => {
      const capped = cappedRoots(readFileSync(srcDir + file, "utf8"));
      return capped.length > (knownCaps[file] ?? 0)
        ? [`${file}: .${capped.join(", .")}`]
        : [];
    });
    expect(
      over,
      'Pass width="wide" or width="reading" to PageLayout instead of a max-width on the page root.',
    ).toEqual([]);
  });

  it("finds the page roots it checks", () => {
    const withRoots = pages.filter((file) =>
      /class="container [\w-]+/.test(readFileSync(srcDir + file, "utf8")),
    );
    expect(withRoots.length).toBeGreaterThan(15);
  });
});
