import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Copy names the university "UW-Madison", never a bare "UW" (owner,
// 2026-12-13): a first-year may not know which UW campus a bare "UW" means.
// Checks every message's English source, the English catalog (which also
// holds messages outside `*.messages.ts`) and the translations.
const modules = import.meta.glob<Record<string, unknown>>(
  "../**/*.messages.ts",
  { eager: true },
);
const projects = import.meta.glob<Record<string, unknown>>(
  "../features/home/student-projects/projects.ts",
  { eager: true },
);
const localesDir = fileURLToPath(new URL("./locales/", import.meta.url));

/** "UW" not followed by "-Madison" or " Madison". */
const bareUw = /\bUW\b(?!-Madison| Madison)/;

/** Names that contain "UW" and are quoted as they are. */
const allowedNames = /UW Course Map/g;

/** Message ids allowed a bare "UW" for now, each with the reason. */
const allowedIds = new Set([
  // The majors pages' copy is being rewritten in its own change.
  "majorNotFound.title",
]);

interface Message {
  readonly id: string;
  readonly text: string;
}

function isDescriptor(
  value: unknown,
): value is { id: string; message: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { id?: unknown }).id === "string" &&
    typeof (value as { message?: unknown }).message === "string"
  );
}

/** Every message descriptor found anywhere in the modules' exports. */
function descriptors(value: unknown): Message[] {
  if (isDescriptor(value)) return [{ id: value.id, text: value.message }];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(descriptors);
}

function translations(locale: string): Message[] {
  const po = readFileSync(`${localesDir}${locale}/messages.po`, "utf8");
  return [
    ...po.matchAll(/^msgid "([^"]+)"\nmsgstr "(.*)"((?:\n".*")*)$/gm),
  ].map((match) => ({
    id: match[1] ?? "",
    text: `${match[2] ?? ""}${match[3] ?? ""}`.replace(/\n?"/g, ""),
  }));
}

function bare(messages: Message[]): string[] {
  return messages
    .filter(
      ({ id, text }) =>
        !allowedIds.has(id) && bareUw.test(text.replace(allowedNames, "")),
    )
    .map(({ id, text }) => `${id}: ${text}`);
}

describe("university name", () => {
  const english = [
    ...Object.values(modules),
    ...Object.values(projects),
  ].flatMap(descriptors);

  it("finds the site's messages", () => {
    expect(english.length).toBeGreaterThan(100);
    expect(english.map(({ id }) => id)).toContain("project.enrollalert");
  });

  it("flags a bare UW and passes UW-Madison", () => {
    expect(bare([{ id: "a", text: "#4 at UW by enrollment" }])).toHaveLength(1);
    expect(bare([{ id: "b", text: "From UW's catalog" }])).toHaveLength(1);
    expect(
      bare([
        { id: "c", text: "#4 at UW-Madison, UW-Madison's and UW Madison" },
        { id: "d", text: "See UW Course Map" },
      ]),
    ).toEqual([]);
  });

  it.each(["en", "es", "zh-CN"])("says UW-Madison in %s", (locale) => {
    expect(
      bare([...(locale === "en" ? english : []), ...translations(locale)]),
      'Write "UW-Madison", or add a name to the allow-list above',
    ).toEqual([]);
  });
});
