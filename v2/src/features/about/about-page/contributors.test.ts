import { describe, expect, it } from "vitest";
import {
  contributorInitials,
  contributorLabel,
  contributors,
  githubAvatarUrl,
  githubProfileUrl,
} from "./contributors.ts";

describe("contributors", () => {
  it("lists unique, non-bot GitHub handles", () => {
    const handles = contributors.map((c) => c.handle.toLowerCase());
    expect(new Set(handles).size).toBe(handles.length);
    for (const contributor of contributors) {
      expect(contributor.handle).toMatch(/^[A-Za-z0-9-]+$/);
      expect(contributor.handle.toLowerCase()).not.toContain("bot");
      expect(contributorInitials(contributor)).toMatch(/^[A-Z0-9]{1,2}$/);
    }
  });

  it("builds GitHub profile URLs, avatar URLs, initials, and labels", () => {
    expect(githubProfileUrl("thekeenant")).toBe(
      "https://github.com/thekeenant",
    );
    expect(githubAvatarUrl("thekeenant")).toBe(
      "https://avatars.githubusercontent.com/thekeenant?s=80",
    );
    expect(
      contributorLabel({ handle: "thekeenant", name: "Keenan Thompson" }),
    ).toBe("Keenan Thompson");
    expect(contributorLabel({ handle: "betrayy" })).toBe("@betrayy");
    expect(
      contributorInitials({ handle: "thekeenant", name: "Keenan Thompson" }),
    ).toBe("KT");
    expect(contributorInitials({ handle: "betrayy" })).toBe("B");
  });
});
