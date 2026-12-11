import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The production build reads compiled catalogs, so a message missing from
// them renders as its raw ICU text, such as "{gpa} GPA from {counts}". Run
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

  // A grade and its count stay on one line on phones, such as "D 8" (#592).
  for (const locale of ["en", "es", "zh-CN"]) {
    it(`keeps each grade beside its count in ${locale}`, () => {
      const po = readFileSync(`${localesDir}${locale}/messages.po`, "utf8");
      const entry = /^msgid "sourceAttribution\.gradeCount"\nmsgstr "(.*)"$/m.exec(po);
      expect(entry?.[1]).toBe("{grade}\u00a0{count}");
    });
  }
});
