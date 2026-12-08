import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Astro builds every file under src/pages into the server as a route, and
// the server loads every route before it listens. A test, spec or story
// there ships its dev-only imports (vitest, storybook) and the production
// server crashes at startup (#209). They sit next to the module the route
// re-exports instead.
const pagesDir = fileURLToPath(new URL("./pages", import.meta.url));
const devOnly = /\.(test|spec|stories)\.[^/]+$/;

describe("src/pages", () => {
  it("holds no test, spec or stories files", () => {
    const files = readdirSync(pagesDir, { recursive: true, encoding: "utf8" });
    expect(files.filter((file) => devOnly.test(file))).toEqual([]);
  });
});
