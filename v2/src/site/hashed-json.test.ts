import { describe, expect, it } from "vitest";
import {
  hashedJson,
  hashedJsonResponse,
  immutableCacheControl,
  staleNameCacheControl,
} from "./hashed-json.ts";

describe("hashedJson", () => {
  it("names the file by its contents", () => {
    const a = hashedJson("subject-names", { "266": "COMP SCI" });
    const same = hashedJson("subject-names", { "266": "COMP SCI" });
    const other = hashedJson("subject-names", { "266": "CS" });
    expect(a.url).toMatch(/^\/subject-names\/[\w-]{16}\.json$/);
    expect(a.json).toBe('{"266":"COMP SCI"}');
    expect(same.url).toBe(a.url);
    expect(other.url).not.toBe(a.url);
  });
});

describe("hashedJsonResponse", () => {
  const file = hashedJson("search-examples", ["Chem 103"]);
  const hash = /\/([\w-]+)\.json$/.exec(file.url)?.[1];

  it("lets the current name be kept for a year", async () => {
    const response = hashedJsonResponse(file, "search-examples", hash);
    expect(response.headers.get("cache-control")).toBe(immutableCacheControl);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual(["Chem 103"]);
  });

  it("answers an old name with today's contents, kept briefly", async () => {
    const response = hashedJsonResponse(file, "search-examples", "old");
    expect(response.headers.get("cache-control")).toBe(staleNameCacheControl);
    expect(await response.json()).toEqual(["Chem 103"]);
  });
});
