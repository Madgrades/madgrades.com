import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { majorNote } from "./major-note.ts";

const note = (slug: string, school = "", page?: string) =>
  withLocale("en", () =>
    majorNote(
      { school, notes: catalogNotes("guide-catalog:ay:2026-27:2", slug) },
      page,
    ),
  );

describe("majorNote", () => {
  it("is the school, then what to know, then the page", () => {
    expect(
      note("animal-sciences-bs", "College of Letters & Science", "Page 1"),
    ).toBe(
      "College of Letters & Science · No new students after Spring 2024 · Page 1",
    );
    expect(note("business-administration-management-bba")).toBe(
      "Online degree · For transfer students",
    );
    expect(note("nursing-bsn-accelerated-program")).toBe(
      "For students who already have a bachelor's degree",
    );
    expect(note("life-sciences-communication-bs")).toBe(
      "New name from Fall 2027: Science Communication BS",
    );
  });

  it("is undefined with nothing to say", () => {
    expect(note("economics-bs")).toBeUndefined();
  });
});
