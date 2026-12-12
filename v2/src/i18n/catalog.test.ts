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
      .filter(
        (match) =>
          `${match[2] ?? ""}${match[3] ?? ""}`.replace(/\n?"/g, "") !== "",
      )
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

  it("has the English catalog in step with the source messages", async () => {
    const english = catalogText("en");
    const messages = await sourceMessages();
    expect(messages.length).toBeGreaterThan(100);
    expect(
      messages.filter(({ id, message }) => english.get(id) !== message),
      "Run `npm run messages`: it rewrites English from the source messages",
    ).toEqual([]);
  });
});

// Internal terms and filler that need our context to read (docs/DESIGN.md,
// "Designing new features for students"). Common shorthand such as "vs.",
// "~" and "/yr" is allowed where space is tight.
const retiredWords =
  /\b(cumulative|whole course|non-letter|term sources?|variants?|pars(e|ed|es|ing)|editions?|provenance|robust|seamless(ly)?|leverag(e|es|ed|ing)|utiliz(e|es|ed|ing))\b|read in full/i;

// Messages in the owner's own words (#568, #612), kept until the owner
// rewords them.
const ownerWording: ReadonlySet<string> = new Set([
  "about.dataErrors",
  "about.dataSource",
  "whatsNew.launch.sources.body",
]);

describe("English copy", () => {
  it("uses no retired internal terms", () => {
    const english = catalogText("en");
    expect(
      [...english]
        .filter(
          ([id, text]) => !ownerWording.has(id) && retiredWords.test(text),
        )
        .map(([id, text]) => `${id}: ${text}`),
      "Say it in the reader's words; see docs/DESIGN.md",
    ).toEqual([]);
  });

  it("names UW's catalog, not the Guide alone", () => {
    const english = catalogText("en");
    expect(
      [...english]
        .filter(([, text]) =>
          /\bGuide\b/.test(text.replaceAll("(the Guide)", "")),
        )
        .map(([id, text]) => `${id}: ${text}`),
      'Say "UW-Madison\'s course catalog (the Guide)" first, then "the catalog"; see docs/DESIGN.md',
    ).toEqual([]);
  });

  it.each([
    ["es", "(la Guía)", /\bGu[ií]a\b|\bGuide\b/],
    ["zh-CN", "（Guide）", /Guide|指南/],
  ] as const)("names UW's catalog in %s", (locale, gloss, bare) => {
    expect(
      [...catalogText(locale)]
        .filter(([, text]) => bare.test(text.replaceAll(gloss, "")))
        .map(([id, text]) => `${id}: ${text}`),
    ).toEqual([]);
  });
});

interface Descriptor {
  readonly id: string;
  readonly message: string;
}

// Every message descriptor the site's modules export, at any depth.
async function sourceMessages(): Promise<Descriptor[]> {
  const files = readdirSync(srcDir, {
    recursive: true,
    encoding: "utf8",
  }).filter(
    (file) =>
      /\.tsx?$/.test(file) &&
      !file.includes("locales") &&
      !/\.(test|stories)\.tsx?$/.test(file) &&
      readFileSync(`${srcDir}${file}`, "utf8").includes("/*i18n*/"),
  );
  const found: Descriptor[] = [];
  const visit = (value: unknown): void => {
    if (typeof value !== "object" || value === null) return;
    const record = value as Record<string, unknown>;
    if (typeof record.id === "string" && typeof record.message === "string") {
      found.push({ id: record.id, message: record.message });
      return;
    }
    for (const child of Object.values(record)) visit(child);
  };
  for (const file of files) {
    visit((await import(`${srcDir}${file}`)) as unknown);
  }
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
