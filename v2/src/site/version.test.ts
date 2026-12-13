import { describe, expect, it } from "vitest";
import { versionResponse } from "./version.ts";

describe("versionResponse", () => {
  it("names the release and build api-v2 serves and the site's revision, uncached", async () => {
    const response = versionResponse(
      {
        dataVersion: "db-2026-12-13-169e502",
        buildRevision: "41845b0f4376a65300bbe51d39e6277dcc58357c",
      },
      "abc123",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toBe(
      "application/json; charset=utf-8",
    );
    expect(await response.json()).toEqual({
      dataVersion: "db-2026-12-13-169e502",
      apiRevision: "41845b0f4376a65300bbe51d39e6277dcc58357c",
      siteRevision: "abc123",
    });
  });

  it("gives a null api revision while api-v2 reports none", async () => {
    const response = versionResponse(
      { dataVersion: "db-2026-12-13-169e502", buildRevision: undefined },
      "abc123",
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      dataVersion: "db-2026-12-13-169e502",
      apiRevision: null,
      siteRevision: "abc123",
    });
  });

  it("answers 503 with no release while api-v2 doesn't answer", async () => {
    const response = versionResponse(undefined, "abc123");
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      dataVersion: null,
      apiRevision: null,
      siteRevision: "abc123",
    });
  });
});
