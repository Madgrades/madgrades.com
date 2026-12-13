import { describe, expect, it } from "vitest";
import { versionResponse } from "./version.ts";

describe("versionResponse", () => {
  it("names the release api-v2 serves and the site's revision, uncached", async () => {
    const response = versionResponse("db-2026-12-13-169e502", "abc123");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toBe(
      "application/json; charset=utf-8",
    );
    expect(await response.json()).toEqual({
      dataVersion: "db-2026-12-13-169e502",
      siteRevision: "abc123",
    });
  });

  it("answers 503 with no release while api-v2 doesn't answer", async () => {
    const response = versionResponse(undefined, "abc123");
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      dataVersion: null,
      siteRevision: "abc123",
    });
  });
});
