import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { pageScriptOnlyModules } from "../integrations/island-runtime-chunk.ts";

// The island runtime chunk leaves out domain code only page scripts use
// (integrations/island-runtime-chunk.ts). Once an island imports one of
// those modules it belongs in the runtime again, so this fails and says
// which island to take off the list for.
const src = fileURLToPath(new URL(".", import.meta.url));
const islands = fileURLToPath(new URL("islands/", import.meta.url));

/** The relative modules a file imports at run time (not `import type`). */
function imports(file: string): string[] {
  const text = readFileSync(file, "utf8");
  return [
    ...text.matchAll(
      /^\s*(?:import|export)(?!\s+type\b)\b[^"']*["'](\.[^"']+)["']|import\(\s*["'](\.[^"']+)["']\s*\)/gm,
    ),
  ]
    .map((match) => match[1] ?? match[2])
    .filter((spec): spec is string => spec !== undefined)
    .map((spec) => join(dirname(file), spec.split("?")[0] ?? spec))
    .filter((target) => /\.(ts|tsx)$/.test(target) && existsSync(target));
}

function reachable(starts: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...starts];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...imports(file));
  }
  return seen;
}

describe("island runtime chunk", () => {
  it("leaves out only modules no island imports", () => {
    const islandFiles = readdirSync(islands, {
      recursive: true,
      encoding: "utf8",
    })
      .filter(
        (file) =>
          /\.(ts|tsx)$/.test(file) &&
          !/\.(test|spec|stories|fixtures)\./.test(file),
      )
      .map((file) => join(islands, file));
    const used = new Set(
      [...reachable(islandFiles)].map((file) => relative(src, file)),
    );
    expect(pageScriptOnlyModules.filter((module) => used.has(module))).toEqual(
      [],
    );
  });
});
