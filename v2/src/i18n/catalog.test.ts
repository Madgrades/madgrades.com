import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The production build reads compiled catalogs, so a message missing from
// them renders as its raw ICU text, such as "{gpa} GPA". Run
// `npm run messages` after adding one and translate it in each locale.
const srcDir = fileURLToPath(new URL("..", import.meta.url));
const localesDir = fileURLToPath(new URL("./locales/", import.meta.url));

function sourceIds(): string[] {
  return readdirSync(srcDir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".messages.ts"))
    .flatMap((file) =>
      [
        ...readFileSync(`${srcDir}${file}`, "utf8").matchAll(
          /\/\*i18n\*\/\s*\{\s*id:\s*"([^"]+)"/g,
        ),
      ].map((match) => match[1] ?? ""),
    );
}

function translated(locale: string): ReadonlySet<string> {
  const po = readFileSync(`${localesDir}${locale}/messages.po`, "utf8");
  // A msgstr may continue on following quoted lines; empty means untranslated.
  return new Set(
    [...po.matchAll(/^msgid "([^"]+)"\nmsgstr "(.*)"((?:\n".*")*)$/gm)]
      .filter((match) => `${match[2] ?? ""}${match[3] ?? ""}`.replace(/\n?"/g, "") !== "")
      .map((match) => match[1] ?? ""),
  );
}

describe("message catalogs", () => {
  const ids = sourceIds();

  it("finds the site's messages", () => {
    expect(ids.length).toBeGreaterThan(100);
  });

  for (const locale of ["en", "es", "zh-CN"]) {
    it(`has every message translated in ${locale}`, () => {
      const have = translated(locale);
      expect(
        ids.filter((id) => !have.has(id)),
        "Run `npm run messages` and translate the new entries",
      ).toEqual([]);
    });
  }

  it("has the English catalog in step with the source messages", () => {
    const english = catalogText("en");
    expect(
      sourceMessages().filter(({ id, message }) => english.get(id) !== message),
      "Run `npm run messages`: it rewrites English from the source messages",
    ).toEqual([]);
  });
});

interface Descriptor {
  readonly id: string;
  readonly message: string;
}

// Every message descriptor the site's modules export, at any depth.
function sourceMessages(): Descriptor[] {
  const modules = import.meta.glob<Record<string, unknown>>(
    [
      "../**/*.messages.ts",
      "../site/whats-new/whats-new-entries.ts",
      "../features/home/student-projects/projects.ts",
    ],
    { eager: true },
  );
  const found: Descriptor[] = [];
  const visit = (value: unknown): void => {
    if (typeof value !== "object" || value === null) return;
    const record = value as Record<string, unknown>;
    if (typeof record["id"] === "string" && typeof record["message"] === "string") {
      found.push({ id: record["id"], message: record["message"] });
      return;
    }
    for (const child of Object.values(record)) visit(child);
  };
  for (const module of Object.values(modules)) visit(module);
  return found;
}

// A locale's msgid to msgstr, with continuation lines joined and escapes read.
function catalogText(locale: string): ReadonlyMap<string, string> {
  const po = readFileSync(`${localesDir}${locale}/messages.po`, "utf8");
  const unquote = (quoted: string): string => JSON.parse(quoted) as string;
  return new Map(
    [...po.matchAll(/^msgid ("[^\n]+")\nmsgstr (".*")((?:\n".*")*)$/gm)].map(
      (match) => [
        unquote(match[1] ?? '""'),
        [match[2] ?? '""', ...(match[3] ?? "").split("\n").filter(Boolean)]
          .map(unquote)
          .join(""),
      ],
    ),
  );
}

