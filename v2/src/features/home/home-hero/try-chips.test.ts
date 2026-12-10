import { describe, expect, it } from "vitest";
import type { Term } from "../../../domain/terms/term.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import {
  maxTryChipLength,
  maxTryCombinedLength,
  selectTryChips,
  tryCoursePool,
  tryInstructorPool,
  trySubjectPool,
} from "./try-chips.ts";

const fall2026: Term = {
  code: 1272,
  season: "fall",
  year: 2026,
  label: "Fall 2026",
};
const spring2026: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};

describe("selectTryChips", () => {
  it("keeps every curated label within the single-chip character bound", () => {
    for (const label of [
      ...tryCoursePool,
      ...trySubjectPool,
      ...tryInstructorPool,
    ]) {
      expect(label.length).toBeLessThanOrEqual(maxTryChipLength);
    }
  });

  it("returns a deterministic balanced trio in hermetic/test mode", () => {
    const chips = withLocale("en", () =>
      selectTryChips({ nextTerm: fall2026, deterministic: true }),
    );
    expect(chips).toEqual([
      { kind: "query", label: "COMP SCI 300" },
      { kind: "query", label: "Mathematics" },
      { kind: "link", label: "Fall 2026", href: "/terms/fall-2026" },
    ]);
  });

  it("rotates across courses, subjects, instructors, and keeps combined length bounded", () => {
    const seenCourses = new Set<string>();
    const seenSubjects = new Set<string>();
    const seenInstructors = new Set<string>();

    // Sweep deterministic pseudo-random values across all pools.
    let seed = 1;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 120; i += 1) {
      const term = i % 2 === 0 ? fall2026 : spring2026;
      const chips = withLocale("en", () =>
        selectTryChips({ nextTerm: term, random: rng }),
      );
      expect(chips).toHaveLength(3);
      expect(chips[0]?.kind).toBe("query");
      expect(chips[1]?.kind).toBe("query");
      expect(chips[2]?.kind).toBe("link");

      const totalLength = chips.reduce((sum, c) => sum + c.label.length, 0);
      expect(totalLength).toBeLessThanOrEqual(maxTryCombinedLength);

      const first = chips[0]?.label ?? "";
      const second = chips[1]?.label ?? "";
      if ((tryCoursePool as readonly string[]).includes(first)) {
        seenCourses.add(first);
      }
      if ((trySubjectPool as readonly string[]).includes(second)) {
        seenSubjects.add(second);
      }
      if ((tryInstructorPool as readonly string[]).includes(second)) {
        seenInstructors.add(second);
      }
    }

    expect(seenCourses.size).toBeGreaterThan(3);
    expect(seenSubjects.size).toBeGreaterThan(2);
    expect(seenInstructors.size).toBeGreaterThan(2);
  });

  it("falls back to an instructor chip when no nextTerm is available", () => {
    const chips = withLocale("en", () =>
      selectTryChips({ nextTerm: undefined, deterministic: true }),
    );
    expect(chips).toEqual([
      { kind: "query", label: "COMP SCI 300" },
      { kind: "query", label: "Mathematics" },
      { kind: "query", label: "Marc Renault" },
    ]);
  });

  it("localizes the semester chip label", () => {
    const zh = withLocale("zh-CN", () =>
      selectTryChips({ nextTerm: fall2026, deterministic: true }),
    );
    expect(zh[2]).toEqual({
      kind: "link",
      label: "2026年秋季",
      href: "/terms/fall-2026",
    });
  });
});
