import { subjectPageRequest, subjectQueryFromUrl } from "./subject-query.ts";

describe("subjectQueryFromUrl", () => {
  it("reads the explore table's page, sort and order", () => {
    expect(
      subjectQueryFromUrl(new URLSearchParams("page=3&sort=gpa&order=asc")),
    ).toEqual({ page: 3, sort: "gpa", order: "asc" });
  });

  it("sorts by A to F grades given, most first, by default", () => {
    const query = subjectQueryFromUrl(new URLSearchParams());
    expect(query).toEqual({ page: 1, sort: "gpa_total", order: "desc" });
    expect(subjectPageRequest(query)).toEqual({
      orderBy: "graded desc",
      offset: 0,
      pageSize: 15,
    });
  });

  it("asks for the page's rows by average class size", () => {
    expect(
      subjectPageRequest({ page: 2, sort: "count_avg", order: "asc" }),
    ).toEqual({ orderBy: "average_graded", offset: 15, pageSize: 15 });
  });
});
