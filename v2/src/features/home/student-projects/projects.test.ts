import { describe, expect, it } from "vitest";
import { isNew, projects } from "./projects.ts";

describe("projects", () => {
  it("marks projects from the last three months as new", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    expect(isNew("2026-04-05", now)).toBe(true);
    expect(isNew("2026-01-01", now)).toBe(false);
  });

  it("keeps today's eight projects with https links", () => {
    expect(projects).toHaveLength(8);
    expect(projects.every((p) => p.url.startsWith("https://"))).toBe(true);
  });
});
