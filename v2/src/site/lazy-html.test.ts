// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLazyContainer, watchLazyHtml } from "./lazy-html.ts";

let stop: AbortController;

beforeEach(() => {
  document.body.innerHTML = "";
  stop = new AbortController();
});

afterEach(() => {
  stop.abort();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("watchLazyHtml", () => {
  it("loads a collapsed details fragment on toggle and deduplicates retries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ html: "<li>Spring 2026</li>" }), {
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    document.body.innerHTML = `
      <details id="d">
        <summary>Sources</summary>
        <ul id="list" data-lazy-html="/courses/gxsj/citations.json?kind=gpa"></ul>
      </details>
    `;
    watchLazyHtml(window, stop.signal);

    const details = document.getElementById("d") as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));

    await vi.waitFor(() => {
      expect(document.getElementById("list")?.innerHTML).toBe(
        "<li>Spring 2026</li>",
      );
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/courses/gxsj/citations.json?kind=gpa",
      { headers: { accept: "application/json" } },
    );
    expect(
      document.getElementById("list")?.hasAttribute("data-lazy-html"),
    ).toBe(false);
    expect(
      document.getElementById("list")?.hasAttribute("data-lazy-loaded"),
    ).toBe(true);

    // Toggling again does not re-fetch.
    details.open = false;
    details.dispatchEvent(new Event("toggle"));
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("appends remaining items when a show-all checkbox is checked", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ html: "<article>7</article>" }), {
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    document.body.innerHTML = `
      <section>
        <input id="all" type="checkbox" class="show-all-input" />
        <div id="grid" data-lazy-html="/courses/gxsj/instructors.json?offset=6"><article>1</article></div>
      </section>
    `;
    watchLazyHtml(window, stop.signal);

    const checkbox = document.getElementById("all") as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      expect(document.getElementById("grid")?.innerHTML).toBe(
        "<article>1</article><article>7</article>",
      );
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("loads all remaining lazy containers on beforeprint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ html: "<li>Row</li>" }), {
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    document.body.innerHTML = `
      <ul id="list" data-lazy-html="/courses/gxsj/citations.json?kind=grades"></ul>
    `;
    watchLazyHtml(window, stop.signal);
    window.dispatchEvent(new Event("beforeprint"));

    await vi.waitFor(() => {
      expect(document.getElementById("list")?.innerHTML).toBe("<li>Row</li>");
    });
  });

  it("keeps data-lazy-html on failure so a later attempt can retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("err", { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ html: "<li>Recovered</li>" }), {
          headers: { "content-type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    document.body.innerHTML = `
      <ul id="list" data-lazy-html="/courses/gxsj/citations.json?kind=gpa"></ul>
    `;
    const list = document.getElementById("list");
    expect(list).not.toBeNull();
    if (list === null) {
      return;
    }

    await loadLazyContainer(list);
    expect(list.innerHTML).toBe("");
    expect(list.getAttribute("data-lazy-html")).toBe(
      "/courses/gxsj/citations.json?kind=gpa",
    );

    await loadLazyContainer(list);
    expect(list.innerHTML).toBe("<li>Recovered</li>");
    expect(list.hasAttribute("data-lazy-html")).toBe(false);
  });
});
