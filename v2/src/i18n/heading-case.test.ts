import { describe, expect, it } from "vitest";

// Headings and chart titles use sentence case (docs/DESIGN.md, "Words",
// 2026-12-12): only the first word and proper nouns start with a capital.
// A heading message is one whose key ends in Title or Heading, or is
// `heading`. Plain `title` and `pageTitle` keys are page titles, which keep
// v1's title case for parity.
const modules = import.meta.glob<Record<string, unknown>>(
  "../**/*.messages.ts",
  { eager: true },
);

/** Words that keep their capital mid-sentence. */
const properNouns = new Set([
  "Badgers",
  "Ed",
  "Gen",
  "Guide",
  "Madgrades",
  "Madison",
  "Office",
  "Registrar",
  "UW",
  "UW-Madison",
]);

interface Message {
  readonly id: string;
  readonly message: string;
}

function isMessage(value: unknown): value is Message {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<Message>).id === "string" &&
    typeof (value as Partial<Message>).message === "string"
  );
}

function headingMessages(): Message[] {
  return Object.values(modules).flatMap((exports) =>
    Object.values(exports).flatMap((group) =>
      typeof group === "object" && group !== null
        ? Object.entries(group).flatMap(([key, value]) =>
            isMessage(value) &&
            (/(Title|Heading)$/.test(key) || key === "heading") &&
            key !== "pageTitle"
              ? [value]
              : [],
          )
        : [],
    ),
  );
}

/** The words after the first that start with a capital but shouldn't. */
function titleCased(message: string): string[] {
  const words = message
    .replace(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, " ")
    .match(/[A-Za-z][\w'’-]*/g);
  return (words ?? [])
    .slice(1)
    .map((word) => word.replace(/['’]s$/, ""))
    .filter(
      (word) =>
        /^[A-Z][a-z]/.test(word) &&
        !properNouns.has(word) &&
        !properNouns.has(word.replace(/s$/, "")),
    );
}

describe("heading case", () => {
  const headings = headingMessages();

  it("finds the site's headings", () => {
    expect(headings.length).toBeGreaterThan(30);
  });

  it("writes every heading in sentence case", () => {
    expect(
      headings
        .filter(({ message }) => titleCased(message).length > 0)
        .map(({ id, message }) => `${id}: ${message}`),
      "Lower-case the word, or add a proper noun to the list above",
    ).toEqual([]);
  });
});
