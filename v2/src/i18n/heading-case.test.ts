import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Headings and chart titles use sentence case (docs/DESIGN.md, "Words",
// 2026-12-12): only the first word and proper nouns start with a capital.
// A heading message is one whose key ends in Title or Heading, or is
// `heading`, or any message passed as a SectionHeader's or ChartCard's
// title. Other `title` and `pageTitle` keys are page titles, which keep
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
  "Madgrades",
  "Madison",
  "UW",
  "UW-Madison",
]);

/** Names made of ordinary words, allowed only as the whole name. */
const properPhrases =
  /Office of the Registrar|(?:the|course|Undergraduate|\{year\}) Guide\b/g;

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

function isHeadingKey(key: string): boolean {
  return (
    (/(Title|Heading)$/.test(key) || key === "heading") && key !== "pageTitle"
  );
}

const srcDir = fileURLToPath(new URL("../", import.meta.url));

/**
 * Messages passed as `title={t(alias.key)}` to a SectionHeader or ChartCard,
 * whatever their key is called, as `module path#export.key`.
 */
function componentTitleRefs(): Set<string> {
  const refs = new Set<string>();
  const files = readdirSync(srcDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter((file) => file.endsWith(".astro"));
  for (const file of files) {
    const text = readFileSync(srcDir + file, "utf8");
    const aliases = new Map<string, string>();
    for (const [, names = "", from = ""] of text.matchAll(
      /import\s*\{([^}]*)\}\s*from\s*"([^"]+\.messages\.ts)"/g,
    )) {
      const path = posix.join(posix.dirname(file), from);
      for (const name of names.split(",")) {
        const [exported = "", alias = exported] = name.trim().split(/\s+as\s+/);
        if (exported !== "") aliases.set(alias, `${path}#${exported}`);
      }
    }
    for (const [tag = ""] of text.matchAll(
      /<(?:SectionHeader|ChartCard)\b[\s\S]*?(?:\/>|\n\s*>)/g,
    )) {
      for (const [, alias = "", key = ""] of tag.matchAll(
        /\stitle=\{t\((\w+)\.(\w+)/g,
      )) {
        const module = aliases.get(alias);
        if (module !== undefined) refs.add(`${module}.${key}`);
      }
    }
  }
  return refs;
}

function headingMessages(): Message[] {
  const titleRefs = componentTitleRefs();
  return Object.entries(modules).flatMap(([path, exports]) =>
    Object.entries(exports).flatMap(([name, group]) =>
      typeof group === "object" && group !== null
        ? Object.entries(group).flatMap(([key, value]) =>
            isMessage(value) &&
            (isHeadingKey(key) ||
              titleRefs.has(`${posix.normalize(path.slice(3))}#${name}.${key}`))
              ? [value]
              : [],
          )
        : [],
    ),
  );
}

/** The words after the first that start with a capital but shouldn't. */
function titleCased(message: string): string[] {
  // Plural and select branches are checked as text; placeholders are not.
  const words = message
    .replace(properPhrases, " ")
    .replace(/\{\w+\}/g, " ")
    .replace(/\{\w+,\s*(?:plural|selectordinal|select),/g, " ")
    .replace(/(?:=\d+|\w+)\s*\{/g, " ")
    .replace(/[{}#]/g, " ")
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

  it("checks the section headers' titles whatever their keys", () => {
    const ids = headings.map(({ id }) => id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "course.instructorsTitle",
        "course.offeringTitle",
        "subject.courses",
      ]),
    );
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
