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
 * each. This list only shrinks: never add to it.
 */
const notYetMoved: Readonly<Record<string, string>> = {
  "ui/share-button/share-drawer.astro": "#809, share sheet",
  "ui/share-button/share-drawer-controller.ts": "#809, share sheet",
  "features/home/leave-site-dialog/leave-site-dialog.astro":
    "#809, leave-site dialog",
  "ui/page-corner/page-corner.astro": "#809, What's new peel",
  "ui/page-corner/page-corner-controller.ts": "#809, What's new peel",
  "ui/site-header/site-header.astro": "#809, header search",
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
          rule.pattern.test(code(file)),
      );
      expect(offenders).toEqual([]);
    });
  }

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
