import type { Expectation, ParityCase } from "./cases.ts";
import {
  courseCodeOf,
  judgeFinal,
  judgeFirst,
  listValues,
  summarize,
  type Reply,
} from "./judge.ts";

const base = new URL("https://beta.madgrades.com");
const reply = (status: number, location?: string, body = ""): Reply => ({
  status,
  location,
  body,
});
const toCourse: Expectation = {
  kind: "redirect",
  to: { kind: "course", code: "gxsj" },
  params: { compareWith: ["gmup"], instructorId: ["6043085"] },
  mentions: [],
};

describe("listValues", () => {
  it("reads every form qs and URLSearchParams write", () => {
    const params = new URLSearchParams(
      "subjects[0]=266&subjects[]=600&subjects=266&other=1",
    );
    expect(listValues(params, "subjects")).toEqual(["266", "600"]);
  });

  it("drops instructor IDs' leading zeros, as v1 wrote them", () => {
    expect(
      listValues(new URLSearchParams("instructors=0006043085"), "instructors"),
    ).toEqual(["6043085"]);
  });
});

describe("courseCodeOf", () => {
  it("reads the code with or without a label", () => {
    expect(courseCodeOf("/courses/gxsj")).toBe("gxsj");
    expect(courseCodeOf("/courses/gxsj/introduction-to-algorithms")).toBe(
      "gxsj",
    );
    expect(courseCodeOf("/search")).toBeUndefined();
  });
});

describe("judgeFirst", () => {
  it("follows a redirect to the right course that keeps the parameters", () => {
    const step = judgeFirst(
      base,
      toCourse,
      reply(
        301,
        "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085&compareWith=gmup",
      ),
    );
    expect(step).toMatchObject({ kind: "follow" });
    expect(step.kind === "follow" && step.url.href).toBe(
      "https://beta.madgrades.com/courses/gxsj/introduction-to-algorithms?instructorId=0006043085&compareWith=gmup",
    );
  });

  it("fails a redirect to another course", () => {
    expect(
      judgeFirst(
        base,
        toCourse,
        reply(301, "/courses/abcd?instructorId=6043085&compareWith=gmup"),
      ),
    ).toEqual({
      kind: "fail",
      got: "301 to /courses/abcd?instructorId=6043085&compareWith=gmup",
    });
  });

  it("fails a redirect that drops a parameter", () => {
    expect(
      judgeFirst(base, toCourse, reply(302, "/courses/gxsj?compareWith=gmup")),
    ).toEqual({
      kind: "fail",
      got: "302 to /courses/gxsj?compareWith=gmup (instructorId not kept)",
    });
  });

  it("fails a redirect off the site", () => {
    expect(
      judgeFirst(
        base,
        toCourse,
        reply(301, "https://example.com/courses/gxsj"),
      ),
    ).toMatchObject({ kind: "fail" });
  });

  it("fails a page where a redirect was expected", () => {
    expect(judgeFirst(base, toCourse, reply(200))).toEqual({
      kind: "fail",
      got: "200",
    });
  });

  it("passes a page that shows every name it must", () => {
    const expectPage: Expectation = {
      kind: "page",
      mentions: ["Agricultural & Applied Economics"],
    };
    expect(
      judgeFirst(
        base,
        expectPage,
        reply(200, undefined, "<b>Agricultural &amp; Applied Economics</b>"),
      ),
    ).toEqual({
      kind: "pass",
    });
    expect(
      judgeFirst(base, expectPage, reply(200, undefined, "<b>nothing</b>")),
    ).toEqual({
      kind: "fail",
      got: '200 without "Agricultural & Applied Economics"',
    });
    expect(judgeFirst(base, expectPage, reply(404))).toEqual({
      kind: "fail",
      got: "404",
    });
  });
});

describe("judgeFinal", () => {
  it("needs the redirect's target to be a page", () => {
    expect(judgeFinal(toCourse, "301 to /courses/gxsj", reply(200))).toEqual({
      kind: "pass",
    });
    expect(judgeFinal(toCourse, "301 to /courses/gxsj", reply(500))).toEqual({
      kind: "fail",
      got: "301 to /courses/gxsj, then 500",
    });
  });
});

describe("summarize", () => {
  const page: Expectation = { kind: "page", mentions: [] };
  const pageCase = (path: string): ParityCase => ({
    category: "pages",
    path,
    expect: page,
  });

  it("counts per category, leaves exceptions out and lists failures", () => {
    const summary = summarize([
      { case: pageCase("/"), verdict: { kind: "pass" } },
      { case: pageCase("/about"), verdict: { kind: "fail", got: "404" } },
      { case: pageCase("/toggle_dev"), verdict: { kind: "fail", got: "404" } },
    ]);
    expect(summary.passed).toBe(1);
    expect(summary.counted).toBe(2);
    expect(summary.report).toContain("pages: 1/2");
    expect(summary.report).toContain("Pass rate: 50.0% (1/2)");
    expect(summary.report).toContain(
      "  /about\n    got:      404\n    expected: 200",
    );
    expect(summary.report).toMatch(/\/toggle_dev \(got 404\): v1's switch/);
  });
});
