import { Code, ConnectError } from "@connectrpc/connect";
import type { APIContext } from "astro";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { VisitorApi } from "../api/server/madgrades-api.ts";
import type { SuggestResult } from "../domain/course/course.ts";
import { GET } from "../pages/suggest.ts";
import { noStoreCacheControl } from "./cache-control.ts";

// The `/suggest` route is tested here: a test under src/pages would ship in
// the server as a route (route-files.test.ts).
const site = vi.hoisted(() => ({ api: {} }));
vi.mock("../api/server/site-api.ts", () => ({ apiForRequest: () => site.api }));

const answer: SuggestResult = {
  courses: [
    {
      id: "c1",
      code: "abcd",
      number: "202",
      subjectCodes: [],
      codes: ["PSYCH 202"],
      title: "Introduction to Psychology",
    },
  ],
  subjects: [],
  instructors: [],
  designations: [],
};
const down = () => Promise.reject(new ConnectError("down", Code.Unavailable));

async function suggest(query: string, api: Partial<VisitorApi>) {
  site.api = { suggest: () => Promise.resolve(answer), ...api };
  const url = new URL(`http://localhost/suggest?${query}`);
  const response = await GET({
    url,
    request: new Request(url),
    clientAddress: "192.0.2.1",
    locals: {},
  } as APIContext);
  const { courses } = (await response.json()) as SuggestResult;
  return {
    courses: courses.map((course) => course.code),
    cache: response.headers.get("cache-control"),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("/suggest", () => {
  it.each([
    ["majors", "query=psycology&majors=1", { majors: down }],
    ["tags", "query=comm+b+humanities&lists=1", { searchPage: down }],
  ])(
    "keeps the courses when it can't look up %s, and isn't cached",
    async (_, query, api) => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      expect(await suggest(query, api)).toEqual({
        courses: ["abcd"],
        cache: noStoreCacheControl,
      });
    },
  );

  it("is cached publicly when nothing is missing", async () => {
    const found = await suggest("query=psycology&majors=1", {
      majors: () => Promise.resolve([]),
    });
    expect(found.courses).toEqual(["abcd"]);
    expect(found.cache).toMatch(/^public, /);
  });
});
