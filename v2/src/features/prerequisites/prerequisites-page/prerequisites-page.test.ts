import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import {
  and,
  audience,
  concurrent,
  course,
  Coverage,
  or,
  view,
} from "../../../api/wire/prerequisites-view.fixtures.ts";
import type { PrerequisitesView } from "../../../domain/prerequisites/prerequisites-view.ts";
import { loadPrerequisites } from "../load-prerequisites.ts";
import PrerequisitesPage from "./prerequisites-page.astro";

const banned = [
  "Read in full",
  "Partly read",
  "Reads as met",
  "Course parts checked",
  "Opens up",
  "eligible",
  "you can enroll",
];

async function render(shown: PrerequisitesView): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(PrerequisitesPage, {
    props: { view: shown, gradeRange: undefined },
  });
}

describe("PrerequisitesPage", () => {
  it("lets a read requirement be ticked, under the warning", async () => {
    const html = await render(
      view(Coverage.FULL, "PSYCH 202", {
        type: "course",
        code: "PSYCH 202",
        printed: "PSYCH 202",
      }),
    );
    expect(html).toContain("Not official. Check UW-Madison&#39;s <a");
    expect(html).toContain('href="https://advising.wisc.edu/find-an-advisor/"');
    expect(html).toContain(
      'href="/sources/guide/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf#page=1958"',
    );
    expect(html).toContain(
      '1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf#page=1958" target="_blank" rel="noopener noreferrer">course catalog (the Guide)</a>',
    );
    expect(html).toMatch(/aria-label="I(&#39;|')ve taken PSYCH 202"/);
    // The Guide's own words, always shown, once.
    expect(
      html.match(/<blockquote[^>]*lang="en"[^>]*>PSYCH 202</g),
    ).toHaveLength(1);
    expect(html).toContain(
      "This course&#39;s requisites: 2026\u2060–\u206027 course catalog, page 1958",
    );
    for (const label of banned) {
      expect(html).not.toContain(label);
    }
  });

  it("shows a partly read requirement as the Guide's words, with no ticks", async () => {
    const html = await render(
      view(Coverage.PARTIAL, "PSYCH 202 or consent of instructor", {
        type: "unparsed",
        text: "PSYCH 202 or consent of instructor",
        mentions: ["PSYCH 202"],
      }),
    );
    expect(html).toContain("PSYCH 202 or consent of instructor");
    expect(html).not.toContain('type="checkbox"');
    expect(html).toContain("Not official");
    expect(html).toContain("We couldn&#39;t fully read these requisites");
    // No rows, and nothing said of courses it can't tell apart.
    expect(html).not.toContain("data-prereq-card");
    expect(html).not.toContain("data-next-requisites");
  });

  it("gives the Guide's words once when it can't read them", async () => {
    const text = "ECON 101 or 215 prior to Fall 2024";
    const html = await render(
      view(Coverage.UNPARSED, text, { type: "unparsed", text }),
    );
    expect(html.split(text)).toHaveLength(2);
  });

  it("marks a course to take in the same semester, apart from one taken (JOURN 203)", async () => {
    const html = await render(
      view(
        Coverage.FULL,
        "Concurrent enrollment in JOURN 202",
        concurrent(course("JOURN 202")),
      ),
    );
    expect(html).toContain("Concurrent enrollment in JOURN 202");
    expect(html).toContain(
      "Concurrent enrollment means taking it in the same semester.",
    );
    expect(html).toContain("Take it in the same semester");
    expect(html).toMatch(
      /aria-label="I(&#39;|')ll take JOURN 202 in the same semester"/,
    );
    expect(html).not.toMatch(/aria-label="I(&#39;|')ve taken JOURN 202"/);
    expect(html).not.toMatch(/pq-group-label">All of these/);
  });

  it("reads 'X, or concurrent enrollment in X' as one course (THEATRE 234)", async () => {
    const html = await render(
      view(
        Coverage.FULL,
        "THEATRE 100, or concurrent enrollment in THEATRE 100",
        or(course("THEATRE 100"), concurrent(course("THEATRE 100"))),
      ),
    );
    expect(html.match(/type="checkbox"/g)).toHaveLength(1);
    expect(html).toContain("Or take it at the same time");
  });

  it("never makes who can't take it a checkbox (ACCT I S 329)", async () => {
    const words =
      "Not open to students declared in Business: Accounting BBA program";
    const html = await render(
      view(
        Coverage.FULL,
        `ACCT I S 100. ${words}`,
        and(course("ACCT I S 100"), audience(words)),
      ),
    );
    expect(html.match(/type="checkbox"/g)).toHaveLength(1);
    expect(html).toMatch(
      new RegExp(`data-prereq-restrictions[^>]*><p[^>]*>${words}<`),
    );
  });

  it("gives an exclusion with a time limit in the Guide's words, never as a check (M E 441)", async () => {
    const words =
      "Not open to students with credit for E C E 739 prior to fall 2024.";
    const html = await render(
      view(Coverage.FULL, `M E 340. ${words}`, course("M E 340"), {
        exclusions: ["E C E 739"],
      }),
    );
    expect(html).toContain("data-prereq-restrictions");
    expect(html).not.toContain("data-prereq-exclusions");
  });

  it("says there's nothing to check off when only an exclusion is printed (ACCT I S 100)", async () => {
    const html = await render(
      view(
        Coverage.NONE,
        "Not open to students with credit for ACCT I S 300",
        undefined,
        { exclusions: ["ACCT I S 300"] },
      ),
    );
    expect(html).toContain("The catalog lists nothing else for this course.");
    expect(html).not.toContain("lists no requisites for this course");
  });

  it("tells none from unknown", async () => {
    const none = await render(view(Coverage.NONE, "None", undefined));
    expect(none).toContain("The catalog lists no requisites for this course.");
    const unknown = await render(view(Coverage.NONE, "", undefined));
    expect(unknown).toContain("We don&#39;t have requisites for PSYCH 403.");
    expect(unknown).not.toContain("lists no requisites");
  });

  it("says which rows it found, with the Guide's words for one it can't sum up", async () => {
    const html = await render(
      view(Coverage.NONE, "None", undefined, {
        later: [
          {
            listing: "L 9",
            text: "PSYCH 403 and two others",
            lastSpring: 2004,
          },
          { listing: "L 1", tree: course("PSYCH 403") },
          { listing: "M 1" },
        ],
      }),
    );
    expect(html).toContain(
      "We found 3 courses in 2 subjects that list PSYCH 403 as a requisite. Some requisites couldn&#39;t be read and may name it too.",
    );
    expect(html).toMatch(
      /Its requisites:(<!-- -->)? ?<span lang="en"[^>]*>PSYCH 403 and two others</,
    );
    expect(html).toContain("Last taught Spring 2004");
    expect(html).toContain("See its page for its requisites");
    expect(html.match(/>No other requisites</g)).toHaveLength(1);
    // Courses go by number within a subject.
    expect(html.indexOf('data-prereq-card="L 1"')).toBeLessThan(
      html.indexOf('data-prereq-card="L 9"'),
    );
    const alone = await render(view(Coverage.NONE, "None", undefined));
    expect(alone).toContain(
      "We found no course that lists PSYCH 403 as a requisite. Some requisites couldn&#39;t be read and may name it too.",
    );
  });

  it("quotes what its requisites require", async () => {
    const html = await render(
      view(Coverage.FULL, "PSYCH 202", course("PSYCH 202"), {
        requisitesOf: { "PSYCH 202": "Sophomore standing" },
      }),
    );
    expect(html).toContain('data-next-requisite="PSYCH 202"');
    expect(html).toMatch(/lang="en"[^>]*>Sophomore standing</);
  });
});

/** The words of every element inside the requisites boxes that holds only text. */
function textOnly(html: string): string[] {
  const panel = /id="requisites"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";
  return [...panel.matchAll(/>([^<>]+)</g)].map((match) =>
    (match[1] ?? "").trim(),
  );
}

// Requisites that mix "and" and "or", from the 2026-27 Guide (entries.csv).
describe("PrerequisitesPage with mixed and/or", () => {
  it.each([
    [
      "ECON 330, page 1019",
      "(ECON 101 and 102) or ECON 111",
      or(and(course("ECON 101"), course("ECON 102")), course("ECON 111")),
    ],
    [
      "ECON 435, page 1024",
      "(ECON 301 or ECON 311) and (ECON 302 or ECON 312) and ECON 330",
      and(
        or(course("ECON 301"), course("ECON 311")),
        or(course("ECON 302"), course("ECON 312")),
        course("ECON 330"),
      ),
    ],
    [
      "ECON 570, page 1035",
      "[ECON 310, (STAT 240 and 340), or (STAT 303 and 333)], and (ECON 301 or 311)",
      and(
        or(
          course("ECON 310"),
          and(course("STAT 240"), course("STAT 340")),
          and(course("STAT 303"), course("STAT 333")),
        ),
        or(course("ECON 301"), course("ECON 311")),
      ),
    ],
  ])(
    "labels every group in %s, with no bare and or or",
    async (_, text, tree) => {
      const html = await render(view(Coverage.FULL, text, tree));
      const words = textOnly(html);
      // A plain "or" shows only as the break between two ways through
      // courses, never between rows inside a box.
      for (const connector of ["and", "or", "AND", "OR"]) {
        expect(
          words.filter((word) => word === connector).length,
        ).toBeLessThanOrEqual(html.split('class="pq-or"').length - 1);
      }
      expect(html).not.toContain("pq-connector");
    },
  );

  it("names a nested group as one row that opens to it", async () => {
    const html = await render(
      view(
        Coverage.FULL,
        "[ECON 310, (STAT 240 and 340), or (STAT 303 and 333)], and (ECON 301 or 311)",
        and(
          or(
            course("ECON 310"),
            and(course("STAT 240"), course("STAT 340")),
            and(course("STAT 303"), course("STAT 333")),
          ),
          or(course("ECON 301"), course("ECON 311")),
        ),
      ),
    );
    expect(html).toContain("You need all of these:");
    expect(html).toContain("All of: STAT 240 and 340");
    expect(html).toContain("All of: STAT 303 and 333");
    expect(html.match(/data-prereq-sub/g)?.length).toBe(2);
  });

  it("puts a second way through courses after a plain or break", async () => {
    const html = await render(
      view(
        Coverage.FULL,
        "(ECON 709 and 710) or (A A E 636 and 637)",
        or(
          and(course("ECON 709"), course("ECON 710")),
          and(course("A A E 636"), course("A A E 637")),
        ),
      ),
    );
    expect(html.split('class="pq-or"').length - 1).toBe(1);
    expect(html).not.toContain("Way 1");
  });
});

describe("loadPrerequisites", () => {
  const shown = view(Coverage.NONE, "", undefined);
  const api = {
    coursePrerequisites: (code: string) =>
      Promise.resolve(code === "nzbq" ? shown : undefined),
  };

  it.each([
    ["a code with the title", "nzbq", "psychology-of-personality", "ready"],
    ["an unknown code", "zzzz", "", "not-found"],
    ["something that isn't a code", "psych-403", "", "not-found"],
  ])("finds %s", async (_, segment, label, kind) => {
    expect((await loadPrerequisites(api, segment, label, "")).kind).toBe(kind);
  });

  it("moves the short URL to the one with the title", async () => {
    expect(await loadPrerequisites(api, "NZBQ", "", "?a=1")).toEqual({
      kind: "moved",
      location: "/courses/nzbq/psychology-of-personality/prerequisites?a=1",
    });
  });
});
