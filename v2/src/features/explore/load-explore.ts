import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type {
  ExploreRequest,
  ExploreView,
  FilterChoice,
} from "../../domain/listing/list-views.ts";
import type { Term } from "../../domain/terms/term.ts";
import { queryString } from "../../domain/url/url-params.ts";
import type {
  ExploreEntity,
  ExploreQuery,
  ExploreSort,
} from "./explore-query.ts";

/** One row of the explore table. */
export interface ExploreRow {
  readonly key: string;
  readonly name: string;
  readonly href: string;
  /** A course's subject codes, such as "COMP SCI 577". */
  readonly codes: readonly string[];
  readonly averageGraded: number;
  readonly graded: number;
  readonly gpa: number | undefined;
}

export interface ExploreData {
  readonly rows: readonly ExploreRow[];
  readonly pages: number;
  /** The oldest term the totals count, since they count every term. */
  readonly firstTerm: Term | undefined;
  /** The picked subjects that exist, for their chips. */
  readonly subjects: readonly FilterChoice[];
  /** The picked instructors that exist; the others are ignored, as v1. */
  readonly instructors: readonly FilterChoice[];
}

const sorts: Readonly<Record<ExploreSort, ExploreRequest["sort"]>> = {
  gpa_total: "graded",
  count_avg: "averageGraded",
  gpa: "gpa",
};

/** Where a row links: a course's page, or a search for the others. */
function hrefOf(entity: ExploreEntity, id: string): string {
  switch (entity) {
    case "course":
      return `/courses/${id}`;
    case "instructor":
      return `/search${queryString({ instructors: [id] })}`;
    case "subject":
      return `/search${queryString({ subjects: [id] })}`;
  }
}

/** Loads a page of the explore table in one call. */
export async function loadExplore(
  api: Pick<VisitorApi, "explorePage">,
  query: ExploreQuery,
): Promise<ExploreData> {
  const view: ExploreView = await api.explorePage({
    entity: query.entity,
    sort: sorts[query.sort],
    ascending: query.order === "asc",
    subjects: query.subjects,
    instructors: query.instructors,
    minGraded: query.minGpaTotal,
    minAverageGraded: query.minCountAvg,
    page: query.page,
  });
  return {
    rows: view.rows.map((row) => ({
      key: row.id,
      name: row.name,
      href: hrefOf(query.entity, row.id),
      codes: row.codes,
      averageGraded: row.averageGraded,
      graded: row.graded,
      gpa: row.gpa,
    })),
    pages: view.pages,
    firstTerm: view.firstTerm,
    subjects: view.subjects,
    instructors: view.instructors,
  };
}
