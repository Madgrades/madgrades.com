// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  formatFilteredCount,
  setMarks,
  directoryFilterUrl,
  watchDirectoryFilter,
} from "./directory-filter.ts";

describe("setMarks", () => {
  it("marks text with < and & as text, not markup", () => {
    const el = document.createElement("span");
    el.textContent = "<b>R&D</b> Labs";
    setMarks(el, [{ start: 3, end: 6 }]);
    expect(el.innerHTML).toBe("&lt;b&gt;<mark>R&amp;D</mark>&lt;/b&gt; Labs");
    expect(el.textContent).toBe("<b>R&D</b> Labs");
    setMarks(el, []);
    expect(el.innerHTML).toBe("&lt;b&gt;R&amp;D&lt;/b&gt; Labs");
  });
});

describe("directoryFilterUrl", () => {
  it("sets and clears q while preserving other query parameters", () => {
    expect(directoryFilterUrl("https://madgrades.com/subjects", "comp")).toBe(
      "/subjects?q=comp",
    );
    expect(
      directoryFilterUrl(
        "https://madgrades.com/subjects?lang=zh-CN#letter-M",
        "comp",
      ),
    ).toBe("/subjects?lang=zh-CN&q=comp");
    expect(
      directoryFilterUrl(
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

describe("watchDirectoryFilter", () => {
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
        <p data-local-count data-count-all="3 subjects A to Z" data-count-one="1 matching subject" data-count-other="0 matching subjects">3 subjects A to Z</p>
        <form data-local-filter action="/subjects" method="get">
          <input name="q" value="" />
          <button type="submit">Search</button>
          <a href="/subjects" data-local-clear hidden>Clear</a>
        </form>
        <nav data-local-letters>
          <a data-letter-link="C" href="#letter-C">C</a>
          <a data-letter-link="M" href="#letter-M">M</a>
        </nav>
        <p data-local-empty hidden>No subjects found.</p>
        <section data-local-group data-letter="C">
          <ol>
            <li data-local-item data-match-extra="266"><a><span data-row-code>COMP SCI</span><span data-row-name>Computer Sciences</span></a></li>
            <li data-local-item data-match-extra="201"><a><span data-row-code>CNSR SCI</span><span data-row-name>Consumer Science</span></a></li>
          </ol>
        </section>
        <section data-local-group data-letter="M">
          <ol><li data-local-item data-match-extra="600"><a><span data-row-code>MATH</span><span data-row-name>Mathematics</span></a></li></ol>
        </section>
      </div>
    `;
    cleanup = watchDirectoryFilter(document);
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
    const count = requireEl("[data-local-count]", HTMLElement);
    const empty = requireEl("[data-local-empty]", HTMLElement);
    const clear = requireEl("[data-local-clear]", HTMLAnchorElement);
    const groupC = requireEl('[data-letter="C"]', HTMLElement);
    const groupM = requireEl('[data-letter="M"]', HTMLElement);
    const linkM = requireEl('[data-letter-link="M"]', HTMLElement);

    input.value = "comp";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(groupC.querySelector("[data-row-name]")?.innerHTML).toBe(
      "<mark>Comp</mark>uter Sciences",
    );
    expect(groupC.hidden).toBe(false);
    expect(groupM.hidden).toBe(true);
    expect(linkM.hidden).toBe(true);
    expect(empty.hidden).toBe(true);
    expect(clear.hidden).toBe(false);
    expect(count.textContent).toBe("1 matching subject");
    expect(window.location.search).toBe("?q=comp");

    input.value = "&";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(empty.hidden).toBe(false);
    expect(count.textContent).toBe("0 matching subjects");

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
    expect(count.textContent).toBe("3 subjects A to Z");
    expect(window.location.search).toBe("");
    expect(document.querySelectorAll("mark")).toHaveLength(0);
  });

  it("finds typos and initials and marks what matched", () => {
    mountDom();
    const input = requireEl('input[name="q"]', HTMLInputElement);
    const groupC = requireEl('[data-letter="C"]', HTMLElement);
    const names = () =>
      [...groupC.querySelectorAll<HTMLElement>("li:not([hidden])")].map(
        (li) => li.querySelector("[data-row-name]")?.innerHTML,
      );

    input.value = "computer scei";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(names()).toEqual(["<mark>Computer</mark> <mark>Sciences</mark>"]);

    // "cs" is the initials of both codes and both names.
    input.value = "cs";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(names()).toEqual([
      "<mark>C</mark>omputer <mark>S</mark>ciences",
      "<mark>C</mark>onsumer <mark>S</mark>cience",
    ]);
    expect(groupC.querySelector("[data-row-code]")?.innerHTML).toBe(
      "<mark>C</mark>OMP <mark>S</mark>CI",
    );

    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(names()).toEqual(["Computer Sciences", "Consumer Science"]);
  });

  it("matches and marks a note when the row has no code", () => {
    window.history.replaceState(null, "", "/majors");
    document.body.innerHTML = `
      <p data-local-count data-count-all="2 majors" data-count-one="1 matching major" data-count-other="0 matching majors">2 majors</p>
      <form data-local-filter><input name="q" value="" /></form>
      <section data-local-group data-letter="A">
        <ol>
          <li data-local-item><a><span data-row-name>Art, BS</span><span data-row-note>School of Education</span></a></li>
          <li data-local-item><a><span data-row-name>Astronomy, BS</span><span data-row-note>College of Letters &amp; Science</span></a></li>
        </ol>
      </section>
    `;
    cleanup = watchDirectoryFilter(document);
    const input = requireEl('input[name="q"]', HTMLInputElement);
    input.value = "educaton";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const visible = [
      ...document.querySelectorAll<HTMLElement>("li:not([hidden])"),
    ];
    expect(visible).toHaveLength(1);
    expect(visible[0]?.querySelector("[data-row-note]")?.innerHTML).toBe(
      "School of <mark>Education</mark>",
    );
  });
});
