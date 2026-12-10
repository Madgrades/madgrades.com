// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  formatFilteredCount,
  matchesSubjectText,
  subjectSearchText,
  subjectsFilterUrl,
  watchSubjectsFilter,
} from "./subjects-filter.ts";

describe("matchesSubjectText", () => {
  const cs = subjectSearchText({
    abbreviation: "COMP SCI",
    name: "Computer Sciences",
    code: "266",
  });

  it("matches empty queries, abbreviations, names, codes and multi-word queries", () => {
    expect(matchesSubjectText(cs, "")).toBe(true);
    expect(matchesSubjectText(cs, "   ")).toBe(true);
    expect(matchesSubjectText(cs, "comp")).toBe(true);
    expect(matchesSubjectText(cs, "sciences 266")).toBe(true);
    expect(matchesSubjectText(cs, "math")).toBe(false);
  });
});

describe("subjectsFilterUrl", () => {
  it("sets and clears q while preserving other query parameters", () => {
    expect(subjectsFilterUrl("https://madgrades.com/subjects", "comp")).toBe(
      "/subjects?q=comp",
    );
    expect(
      subjectsFilterUrl(
        "https://madgrades.com/subjects?lang=zh-CN#letter-M",
        "comp",
      ),
    ).toBe("/subjects?lang=zh-CN&q=comp");
    expect(
      subjectsFilterUrl(
        "https://madgrades.com/subjects?q=comp&lang=zh-CN",
        "  ",
      ),
    ).toBe("/subjects?lang=zh-CN");
  });
});

describe("formatFilteredCount", () => {
  const templates = {
    all: "2 subjects A to Z",
    one: "1 matching subject",
    other: "0 matching subjects",
  };

  it("formats unfiltered, singular and plural counts", () => {
    expect(formatFilteredCount(2, "", templates)).toBe("2 subjects A to Z");
    expect(formatFilteredCount(1, "comp", templates)).toBe(
      "1 matching subject",
    );
    expect(formatFilteredCount(0, "zzz", templates)).toBe(
      "0 matching subjects",
    );
    expect(formatFilteredCount(5, "s", templates)).toBe("5 matching subjects");
  });
});

describe("watchSubjectsFilter", () => {
  let cleanup: (() => void) | undefined;

  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "/subjects");
  });

  function mountDom() {
    window.history.replaceState(null, "", "/subjects");
    document.body.innerHTML = `
      <div class="subjects-directory">
        <p data-subjects-count data-count-all="2 subjects A to Z" data-count-one="1 matching subject" data-count-other="0 matching subjects">2 subjects A to Z</p>
        <form data-subjects-filter action="/subjects" method="get">
          <input name="q" value="" />
          <button type="submit">Search</button>
          <a href="/subjects" data-subjects-clear hidden>Clear</a>
        </form>
        <nav data-subjects-letters>
          <a data-letter-link="C" href="#letter-C">C</a>
          <a data-letter-link="M" href="#letter-M">M</a>
        </nav>
        <p data-subjects-empty hidden>No subjects found.</p>
        <section data-subject-group data-letter="C">
          <li data-subject-item data-filter-text="comp sci computer sciences 266">Computer Sciences</li>
        </section>
        <section data-subject-group data-letter="M">
          <li data-subject-item data-filter-text="math mathematics 600">Mathematics</li>
        </section>
      </div>
    `;
    cleanup = watchSubjectsFilter(document);
  }

  function requireEl<T extends HTMLElement>(
    selector: string,
    ctor: new () => T,
  ): T {
    const el = document.querySelector(selector);
    if (!(el instanceof ctor)) {
      throw new Error(`Missing test element: ${selector}`);
    }
    return el;
  }

  it("filters rendered rows immediately on input, updates count, empty state and URL", () => {
    mountDom();
    const input = requireEl('input[name="q"]', HTMLInputElement);
    const count = requireEl("[data-subjects-count]", HTMLElement);
    const empty = requireEl("[data-subjects-empty]", HTMLElement);
    const clear = requireEl("[data-subjects-clear]", HTMLAnchorElement);
    const groupC = requireEl('[data-letter="C"]', HTMLElement);
    const groupM = requireEl('[data-letter="M"]', HTMLElement);
    const linkM = requireEl('[data-letter-link="M"]', HTMLElement);

    input.value = "comp";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(groupC.hidden).toBe(false);
    expect(groupM.hidden).toBe(true);
    expect(linkM.hidden).toBe(true);
    expect(empty.hidden).toBe(true);
    expect(clear.hidden).toBe(false);
    expect(count.textContent).toBe("1 matching subject");
    expect(window.location.search).toBe("?q=comp");

    input.value = "does-not-exist";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(groupC.hidden).toBe(true);
    expect(groupM.hidden).toBe(true);
    expect(empty.hidden).toBe(false);
    expect(count.textContent).toBe("0 matching subjects");

    clear.click();

    expect(input.value).toBe("");
    expect(groupC.hidden).toBe(false);
    expect(groupM.hidden).toBe(false);
    expect(empty.hidden).toBe(true);
    expect(clear.hidden).toBe(true);
    expect(count.textContent).toBe("2 subjects A to Z");
    expect(window.location.search).toBe("");
  });
});
