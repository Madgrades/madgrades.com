import { describe, expect, it } from "vitest";
import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import type { DesignationList } from "../../../domain/course/course-tags.ts";
import type {
  SearchRequest,
  SearchView,
} from "../../../domain/listing/list-views.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import { catalogTags } from "./named-tags.fixtures.ts";
import { suggestTags, type OfferedTags } from "./suggest-tags.ts";

const page: SearchView = {
  exactMatches: [],
  courses: [],
  total: 0,
  pages: 1,
  subjects: [],
  instructors: [],
  compareCourse: undefined,
  correctedQuery: undefined,
  designations: [],
};

/** An API where `total` courses have any set of tags, and what it was asked. */
function api(total: number) {
  const asked: (readonly string[] | undefined)[] = [];
  const searchPage = ((request: SearchRequest) => {
    asked.push(request.designations);
    return Promise.resolve({ ...page, total });
  }) as VisitorApi["searchPage"];
  return { asked, searchPage };
}
const nothing: OfferedTags = { tags: [], lead: false };
const all = () => Promise.resolve(catalogTags);
const only = (slug: string): readonly DesignationList[] =>
  catalogTags.filter((d) => d.slug === slug);
const both = [
  ...only("comm-qr/communication-b"),
  ...only("breadth/humanities"),
];

describe("suggestTags", () => {
  it("offers two requirements as one list first, then each", async () => {
    const client = api(23);
    expect(
      await suggestTags(client, "comm b humanities", nothing, all),
    ).toEqual({
      tags: [
        {
          slugs: ["comm-qr/communication-b", "breadth/humanities"],
          name: "Communication B and Breadth: Humanities",
          courseCount: 23,
        },
        ...both,
      ],
      lead: true,
    });
    expect(client.asked).toEqual([
      ["comm-qr/communication-b", "breadth/humanities"],
    ]);
  });

  it("leaves out a combination no course has", async () => {
    const offered = await suggestTags(
      api(0),
      "comm b humanities",
      nothing,
      all,
    );
    expect(offered.tags).toEqual(both);
  });

  it("keeps the API's own matches, without asking for more", async () => {
    const client = api(1);
    const found = { tags: only("ethnic-st/ethnic-studies"), lead: true };
    const never = () => Promise.reject(new Error("asked for every tag"));
    expect(await suggestTags(client, "ethnic studies", found, never)).toEqual(
      found,
    );
    expect(client.asked).toEqual([]);
  });

  it("puts a tag named in Chinese before the API's match on its letter", async () => {
    const found = {
      tags: [...only("comm-qr/quantitative-reasoning-b"), ...both],
      lead: false,
    };
    const offered = await withLocale("zh-CN", () =>
      suggestTags(api(1), "沟通B", found, all),
    );
    expect(offered).toEqual({
      tags: only("comm-qr/communication-b"),
      lead: true,
    });
    expect(await suggestTags(api(1), "comm b hist", found, all)).toEqual(found);
  });

  it("offers no tag for 'easy a', whatever the API found", async () => {
    const found = { tags: only("comm-qr/communication-a"), lead: false };
    expect(await suggestTags(api(1), "easy a", found, all)).toEqual(nothing);
  });

  it("leaves out Honors Optional, unless it is what the search names", async () => {
    const honors = (value: string): DesignationList => ({
      slug: value,
      category: "Honors",
      value,
      courseCount: 1,
    });
    const honorsOnly = honors("Honors Only Courses (H)");
    const optional = honors("Honors Optional (%)");
    const offered = (tags: readonly DesignationList[]) =>
      suggestTags(api(1), "honors", { tags, lead: true }, all);
    expect((await offered([honorsOnly, optional])).tags).toEqual([honorsOnly]);
    expect((await offered([optional])).tags).toEqual([optional]);
  });
});
