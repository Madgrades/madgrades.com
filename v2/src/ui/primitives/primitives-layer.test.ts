import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// ui/primitives is the framework-free part of ui that islands may import
// too (docs/ARCHITECTURE.md). It may import only itself, domain, i18n and
// the browser API client, and no framework, so an island never pulls in
// Astro or the rest of ui through it. ESLint can't check where a relative
// path lands at every folder depth, so this resolves each import.
const src = fileURLToPath(new URL("../..", import.meta.url));
const primitives = fileURLToPath(new URL(".", import.meta.url));
const allowed = ["ui/primitives/", "domain/", "i18n/", "api/"];
const bannedPackages = /^(preact|astro|@astrojs\/|@preact\/)/;

function files(): string[] {
  return readdirSync(primitives, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(ts|tsx)$/.test(file) && !file.includes(".test."))
    .map((file) => join(primitives, file));
}

function imports(file: string): string[] {
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(/^\s*(?:import|export)\b[^"']*["']([^"']+)["']/gm)]
    .map((match) => match[1])
    .filter((spec): spec is string => spec !== undefined);
}

describe("ui/primitives", () => {
  it("imports only itself, domain, i18n and the browser API client", () => {
    const offenders: string[] = [];
    for (const file of files()) {
      for (const spec of imports(file)) {
        const name = relative(src, file);
        if (spec.startsWith(".")) {
          const target = relative(src, join(dirname(file), spec));
          if (
            !allowed.some((prefix) => target.startsWith(prefix)) ||
            target.startsWith("api/server/")
          ) {
            offenders.push(`${name} -> ${target}`);
          }
        } else if (bannedPackages.test(spec)) {
          offenders.push(`${name} -> ${spec}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
