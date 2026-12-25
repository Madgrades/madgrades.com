import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import type { SearchView } from "../../domain/listing/list-views.ts";
import type { MajorMatches } from "../../domain/program/major.ts";
import {
  majorsForMisspelled,
  withCorrectedMajors,
} from "./corrected-majors.ts";

const psychology = {
  slug: "psychology-ba",
  name: "Psychology, BA",
  degree: "BA",
  school: "",
  page: undefined,
  notes: catalogNotes("", ""),
};
const matches: MajorMatches = { majors: [psychology], lead: false };
const results: SearchView = {
  exactMatches: [],
  courses: [],
  total: 0,
  pages: 0,
  subjects: [],
  instructors: [],
  compareCourse: undefined,
  correctedQuery: undefined,
  designations: [],
};
const firstPage = { page: 1, compareWith: undefined };

/** An API that corrects "psycology", and records what it was asked. */
function fakeApi(fail = false) {
  const asked: string[] = [];
  return {
    asked,
    majors: () => Promise.resolve([psychology]),
    suggest: (query: string) => {
      asked.push(`suggest:${query}`);
      return fail
        ? Promise.reject(new Error("down"))
        : Promise.resolve({
            courses: [],
            instructors: [],
            subjects: [],
            designations: [],
            majors: query === "psychology" ? matches : undefined,
          });
    },
    searchPage: ({ query }: { query: string }) => {
      asked.push(`search:${query}`);
      return Promise.resolve({
        ...results,
        correctedQuery: query === "psycology" ? "psychology" : undefined,
      });
    },
  };
}

describe("withCorrectedMajors", () => {
  it("adds the majors the corrected words name", async () => {
    const found = await withCorrectedMajors(
      fakeApi(),
      { ...results, correctedQuery: "psychology" },
      firstPage,
    );
    expect(found?.majors).toEqual(matches);
  });

  it("asks nothing for words spelled right, or a later page", async () => {
    const api = fakeApi();
    await withCorrectedMajors(api, results, firstPage);
    await withCorrectedMajors(
      api,
      { ...results, correctedQuery: "psychology" },
      { page: 2, compareWith: undefined },
    );
    expect(api.asked).toEqual([]);
  });

  it("fails when the majors can't be read, so the page can say it's partial", async () => {
    await expect(
      withCorrectedMajors(
        fakeApi(true),
        { ...results, correctedQuery: "psychology" },
        firstPage,
      ),
    ).rejects.toThrow("down");
  });
});

describe("majorsForMisspelled", () => {
  it("finds the majors once search corrects the words", async () => {
    expect(await majorsForMisspelled(fakeApi(), "psycology")).toEqual(matches);
  });

  it("fails when the majors can't be read", async () => {
    await expect(
      majorsForMisspelled(fakeApi(true), "psycology"),
    ).rejects.toThrow("down");
  });

  it("asks search nothing for words near no major's name", async () => {
    const api = fakeApi();
    expect(await majorsForMisspelled(api, "smith")).toBeUndefined();
    expect(api.asked).toEqual([]);
  });
});
