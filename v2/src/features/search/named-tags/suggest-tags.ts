import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import {
  type DesignationList,
  isOffered,
  type TagSuggestion,
} from "../../../domain/course/course-tags.ts";
import { designationNames } from "../designation-list/designation-list-name.ts";
import { namedTags, namesNoTag } from "./named-tags.ts";

/** The tags a search offers, and whether they come before its courses. */
export interface OfferedTags {
  readonly tags: readonly TagSuggestion[];
  readonly lead: boolean;
}

/** Everything a tag search leaves empty: any course, by relevance. */
const anyCourse = {
  query: "",
  subjects: [],
  instructors: [],
  sort: "relevance",
  page: 1,
  compareWith: undefined,
} as const;

/** Every catalog tag. */
export async function allTags(
  api: Pick<VisitorApi, "searchPage">,
): Promise<readonly DesignationList[]> {
  const page = await api.searchPage({ ...anyCourse, listDesignations: true });
  return page.allDesignations ?? [];
}

/**
 * The matches without a tag left out of suggestions, unless it is the only
 * one: "honors" doesn't list Honors Optional, and its full name still does.
 */
function offeredOf(matched: OfferedTags): OfferedTags {
  const tags = matched.tags.filter((tag) => "slugs" in tag || isOffered(tag));
  return tags.length === 0 ? matched : { ...matched, tags };
}

/**
 * The tags to offer for `query`: those api-v2 says it names outright, else the
 * ones named in the page's language or several at once, else api-v2's guesses. Several come
 * first as one list, so picking it loses none of them, when any course has
 * them all; then each by itself.
 */
export async function suggestTags(
  api: Pick<VisitorApi, "searchPage">,
  query: string,
  matched: OfferedTags,
  all: () => Promise<readonly DesignationList[]>,
): Promise<OfferedTags> {
  if (namesNoTag(query)) {
    return { tags: [], lead: false };
  }
  const found = offeredOf(matched);
  if (found.lead && found.tags.length > 0) {
    return found;
  }
  const named = namedTags(query, await all());
  if (named.kind === "none") {
    return found;
  }
  if (named.kind === "one") {
    return offeredOf({ tags: named.tags, lead: true });
  }
  const sets = await Promise.all(
    named.sets.map(async (set) => {
      const slugs = set.map((d) => d.slug);
      const page = await api.searchPage({ ...anyCourse, designations: slugs });
      return {
        slugs,
        name: designationNames(set),
        courseCount: page?.total ?? 0,
      };
    }),
  );
  const single = new Map(named.sets.flat().map((d) => [d.slug, d]));
  return {
    tags: [...sets.filter((set) => set.courseCount > 0), ...single.values()],
    lead: true,
  };
}
