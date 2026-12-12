import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Every page is one of two widths, set by PageLayout's `width` prop
// (docs/DESIGN.md, "Page widths"). A page that caps its own `.container`
// drifts from the rest, as /about, /ai and /labs each did with a different
// width, so a max-width on a page's root fails here.
const srcDir = fileURLToPath(new URL("../../", import.meta.url));

const files = readdirSync(srcDir, { recursive: true, encoding: "utf8" })
  .map((file) => file.split("\\").join("/"))
  .filter(
    (file) => /^(features|pages)\//.test(file) && !file.includes(".test."),
  );
const pages = files.filter((file) => file.endsWith(".astro"));
const inlineCss = files.filter((file) => file.endsWith("-css.ts"));

/** The classes beside `container` on a page's root element. */
function rootClasses(text: string): string[] {
  const lists = [
    ...text.matchAll(/class="([^"]*\bcontainer\b[^"]*)"/g),
    ...text.matchAll(/class:list=\{\[([^\]]*"container"[^\]]*)\]/g),
  ].map((match) => match[1] ?? "");
  return lists.flatMap((list) =>
    [...list.matchAll(/[\w-]+/g)]
      .map((name) => name[0])
      .filter((name) => name !== "container"),
  );
}

const allRoots = [
  ...new Set(
    pages.flatMap((file) => rootClasses(readFileSync(srcDir + file, "utf8"))),
  ),
];

/**
 * Selectors that cap one of `roots`: a rule setting max-width or
 * max-inline-size whose last compound selector (the element it styles)
 * holds the root class, inside :global() or with other classes too.
 */
function cappedRoots(css: string, roots: readonly string[]): string[] {
  const names = ["container", ...roots];
  const capped = new Set<string>();
  for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\bmax-(?:width|inline-size)\s*:/.test(rule[2] ?? "")) continue;
    for (const selector of (rule[1] ?? "").split(",")) {
      const last =
        selector
          .replace(/:global\(([^)]*)\)/g, "$1")
          .trim()
          .split(/\s*[\s>+~]\s*/)
          .at(-1) ?? "";
      for (const name of names) {
        if (new RegExp(String.raw`\.${name}(?![\w-])`).test(last)) {
          capped.add(name);
        }
      }
    }
  }
  return [...capped];
}

function styleOf(text: string): string {
  const start = text.indexOf("<style");
  return start === -1 ? "" : text.slice(start);
}

/** Pages whose own cap is being removed in an open PR. */
const knownCaps: Readonly<Record<string, number>> = {
  // #830 drops it in the major page redesign.
  "features/majors/major-page/major-page.astro": 1,
};

describe("page widths", () => {
  it("no page sets its own column width", () => {
    const over = [
      ...pages.map((file) => {
        const text = readFileSync(srcDir + file, "utf8");
        return [file, cappedRoots(styleOf(text), rootClasses(text))] as const;
      }),
      ...inlineCss.map(
        (file) =>
          [
            file,
            cappedRoots(readFileSync(srcDir + file, "utf8"), allRoots),
          ] as const,
      ),
    ].flatMap(([file, capped]) =>
      capped.length > (knownCaps[file] ?? 0)
        ? [`${file}: .${capped.join(", .")}`]
        : [],
    );
    expect(
      over,
      'Pass width="wide" or width="reading" to PageLayout instead of a max-width on the page root.',
    ).toEqual([]);
  });

  it("finds the page roots it checks", () => {
    expect(allRoots.length).toBeGreaterThan(15);
  });

  it("catches each way of writing a cap", () => {
    const roots = ["about-page"];
    for (const css of [
      ".about-page { max-width: 50rem; }",
      ".container { max-inline-size: 50rem; }",
      ":global(.about-page) { max-width: 50rem; }",
      ".container.about-page { max-width: 50rem; }",
      "main > .about-page.wide { max-width: 50rem; }",
      "@media (min-width: 40rem) { .x, .about-page { max-width: 50rem; } }",
    ]) {
      expect(cappedRoots(css, roots), css).not.toEqual([]);
    }
    expect(
      cappedRoots(".about-page .intro { max-width: 36rem; }", roots),
    ).toEqual([]);
    expect(rootClasses('<div class="about-page container">')).toEqual([
      "about-page",
    ]);
    expect(
      rootClasses('<div class:list={["container", "about-page"]}>'),
    ).toEqual(["about-page"]);
  });
});
