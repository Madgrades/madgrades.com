// Data the search box loads only once it is used or hydrated, from JSON
// files named by their contents (src/site/hashed-json.ts), so pages carry
// just the files' URLs and browsers keep the files across pages.
import { loadJsonFile } from "../../api/browser/json-file.ts";

/** Subject abbreviations by code, for the suggestions' course codes. */
export type SubjectNames = Readonly<Record<string, string>>;

/** The abbreviations; none if the file fails, so codes show as numbers. */
export async function loadSubjectNames(url: string): Promise<SubjectNames> {
  const file = await loadJsonFile(url);
  if (typeof file !== "object" || file === null || Array.isArray(file)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(file).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

/** The examples typed into the placeholder; none if the file fails. */
export async function loadExamples(url: string): Promise<readonly string[]> {
  const file = await loadJsonFile(url);
  return Array.isArray(file)
    ? file.filter((e): e is string => typeof e === "string")
    : [];
}
