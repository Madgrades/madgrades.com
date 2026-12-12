import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Popups have one shell (CLAUDE.md, UI rule 2): OverlaySheet draws the
// dialog, and overlay-history.ts opens it on its own history entry. A
// dialog, modal or history entry made anywhere else is a second popup
// mechanism, which is how the compare picker's sheet drifted from the
// filters' (#809). Each popup also needs its row in e2e/back-contract.spec.ts,
// which names its dialog by ID.
const src = fileURLToPath(new URL("../..", import.meta.url));
const shell = "ui/overlay-sheet/overlay-sheet.astro";
const controller = "ui/primitives/overlay/overlay-history.ts";

/**
 * Popups not yet moved onto the shell, with the pull request that moves
 * each. Empty now; never add to it.
 */
const notYetMoved: Readonly<Record<string, string>> = {};

/**
 * Popups that draw their own frame but open, close and take their history
 * entry through the controller (`watchOverlay`), with the shell's close
 * button. The What's new peel turns like a page from the header's corner,
 * and the header search is the search box itself, inline on wide screens
 * and full screen on phones; neither fits a bottom sheet or card. Never add
 * to it: a new popup uses OverlaySheet.
 */
const ownFrame: Readonly<Record<string, string>> = {
  "ui/page-corner/page-corner.astro":
    "ui/page-corner/page-corner-controller.ts",
  "ui/site-header/site-header.astro": "ui/site-header/site-header.astro",
};

const rules: readonly { name: string; pattern: RegExp; home: string }[] = [
  { name: "a <dialog> element", pattern: /<dialog\b/, home: shell },
  {
    name: "role=dialog",
    pattern: /role=["{]?["']?(alert)?dialog/,
    home: shell,
  },
  {
    name: "a popover attribute",
    pattern: /<[a-z][^<>]*\spopover(=|\s|\/?>)/,
    home: shell,
  },
  { name: "showModal()", pattern: /\.showModal\(/, home: controller },
  {
    name: "history.pushState",
    pattern: /history\.pushState\(/,
    home: controller,
  },
  { name: "history.back()", pattern: /history\.back\(/, home: controller },
];

/** A file's code without its comments, which may name these freely. */
function code(file: string): string {
  return readFileSync(join(src, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

function sourceFiles(): string[] {
  return readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
    (file) =>
      /\.(astro|ts|tsx)$/.test(file) &&
      !/\.(test|spec|stories)\.[^/]+$/.test(file) &&
      !file.startsWith("gen/"),
  );
}

describe("the overlay shell", () => {
  const files = sourceFiles();

  for (const rule of rules) {
    it(`is the only place with ${rule.name}`, () => {
      const offenders = files.filter(
        (file) =>
          file !== rule.home &&
          !(file in notYetMoved) &&
          !(rule.home === shell && file in ownFrame) &&
          rule.pattern.test(code(file)),
      );
      expect(offenders).toEqual([]);
    });
  }

  it("wires each popup with its own frame through the controller", () => {
    expect(Object.keys(ownFrame)).toEqual([
      "ui/page-corner/page-corner.astro",
      "ui/site-header/site-header.astro",
    ]);
    for (const [markup, script] of Object.entries(ownFrame)) {
      expect(code(markup), markup).toMatch(
        /<dialog\b[^>]*\sdata-overlay-sheet\b/,
      );
      expect(code(markup), markup).toMatch(
        /<button\b[^>]*class="overlay-sheet-close[^>]*\sdata-closes-sheet\b/,
      );
      expect(code(script), script).toMatch(/\bwatchOverlay\(/);
    }
  });

  it("has a back-contract row for each popup", () => {
    const spec = readFileSync(
      fileURLToPath(
        new URL("../../../e2e/back-contract.spec.ts", import.meta.url),
      ),
      "utf8",
    );
    const ids = files.flatMap((file) =>
      [
        ...code(file).matchAll(
          /<(?:OverlaySheet|FilterSheet)\b[^>]*?\sid="([^"]+)"/g,
        ),
      ].map((match) => match[1] ?? ""),
    );
    expect(ids.length).toBeGreaterThan(0);
    const missing = ids.filter((id) => !spec.includes(`#${id}`));
    expect(missing).toEqual([]);
  });

  it("lists only popups that still bypass it", () => {
    const moved = Object.keys(notYetMoved).filter(
      (file) => !rules.some((rule) => rule.pattern.test(code(file))),
    );
    expect(moved).toEqual([]);
  });
});
