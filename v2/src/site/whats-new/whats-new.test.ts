import { describe, expect, it } from "vitest";
import { withLocale } from "../../i18n/i18n.ts";
import { whatsNewEntries } from "./whats-new-entries.ts";
import type { WhatsNewEntry } from "./whats-new-entry.ts";
import { launchHighlights, showEntry } from "./whats-new.ts";

describe("whatsNewEntries", () => {
  it("has unique, anchor-safe ids", () => {
    const ids = whatsNewEntries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it("lists real calendar days, newest first", () => {
    const days = whatsNewEntries.map((entry) => entry.date);
    for (const day of days) {
      expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10)).toBe(day);
    }
    expect([...days].sort().reverse()).toEqual(days);
  });

  it("has one launch with at least four highlights for the beta welcome", () => {
    const launches = whatsNewEntries.filter((entry) => entry.kind === "launch");
    expect(launches).toHaveLength(1);
    expect(launchHighlights(whatsNewEntries, 4)).toHaveLength(4);
  });

  it("reads as plain student copy: no em-dashes", () => {
    for (const entry of whatsNewEntries) {
      const shown = showEntry(entry);
      const text = [
        shown.title,
        shown.summary,
        ...shown.paragraphs,
        ...shown.highlights.flatMap((h) => [h.title, h.body]),
      ].join(" ");
      expect(text).not.toContain("—");
    }
  });

  it("dates today's launch on its own day in every language", () => {
    const launch = whatsNewEntries.find(
      (entry) => entry.id === "new-madgrades",
    );
    expect(launch?.date).toBe("2026-12-10");
    if (launch === undefined) {
      return;
    }
    expect(withLocale("en", () => showEntry(launch).date)).toBe(
      "December 10, 2026",
    );
    expect(withLocale("es", () => showEntry(launch).date)).toBe(
      "10 de diciembre de 2026",
    );
    expect(withLocale("zh-CN", () => showEntry(launch).date)).toBe(
      "2026年12月10日",
    );
  });

  it("links only to site paths and Madgrades' own repos", () => {
    for (const entry of whatsNewEntries.map(showEntry)) {
      for (const href of [
        entry.link?.href,
        ...entry.highlights.map((h) => h.href),
      ]) {
        if (href !== undefined) {
          expect(href).toMatch(/^(\/[a-z]|https:\/\/github\.com\/Madgrades\/)/);
        }
      }
    }
  });
});

describe("showEntry", () => {
  const grades: WhatsNewEntry = {
    kind: "grades",
    id: "grades-fall-2026",
    date: "2027-01-20",
    term: { season: "fall", year: 2026 },
  };

  it("announces a semester's new grades from its term alone", () => {
    const shown = withLocale("en", () => showEntry(grades));
    expect(shown).toEqual({
      id: "grades-fall-2026",
      isoDate: "2027-01-20",
      date: "January 20, 2027",
      title: "Fall 2026 grades are in",
      summary: "See how every course did in Fall 2026.",
      paragraphs: [],
      link: { kind: "try", href: "/terms/fall-2026" },
      highlights: [],
    });
  });

  it("translates the copy and the date", () => {
    const es = withLocale("es", () => showEntry(grades));
    expect(es.title).toBe("Ya están las calificaciones de Otoño 2026");
    const zh = withLocale("zh-CN", () => showEntry(grades));
    expect(zh.title).toContain("2026");
    expect(zh.date).toContain("2027");
  });
});
