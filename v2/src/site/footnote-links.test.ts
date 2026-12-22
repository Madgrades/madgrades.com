// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { footnoteLinks } from "./footnote-links.ts";

const page = `
  <p><a id="dagger" href="#sources-course-2">‡</a></p>
  <a id="plain" href="#elsewhere">Elsewhere</a>
  <section id="elsewhere"></section>
  <details id="sources" data-sources-disclosure>
    <summary>Sources</summary>
    <section id="sources-course-2" data-footnote tabindex="-1">
      <h3><span data-footnote-mark>‡</span> Weighted GPA</h3>
    </section>
  </details>
`;

const details = () => document.getElementById("sources") as HTMLDetailsElement;
const link = (id: string) => document.getElementById(id) as HTMLAnchorElement;

let stop: AbortController;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = page;
  history.replaceState(null, "", "/courses/x");
  stop = new AbortController();
  footnoteLinks(window, stop.signal);
});
afterEach(() => {
  stop.abort();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("footnoteLinks", () => {
  it("opens the folded footnote a dagger links to and focuses it", () => {
    link("dagger").click();
    expect(details().open).toBe(true);
    vi.runAllTimers();
    expect(document.activeElement?.id).toBe("sources-course-2");
  });

  it("returns focus to the dagger when Back leaves the footnote", () => {
    link("dagger").click();
    vi.runAllTimers();
    history.replaceState(null, "", "/courses/x");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(document.activeElement?.id).toBe("dagger");
  });

  it("leaves focus alone for a link to anything but a footnote", () => {
    link("plain").click();
    vi.runAllTimers();
    expect(document.activeElement).toBe(document.body);
  });

  it("opens a footnote's disclosure when the page loads at its hash", () => {
    stop.abort();
    document.body.innerHTML = page;
    history.replaceState(null, "", "/courses/x#sources-course-2");
    stop = new AbortController();
    footnoteLinks(window, stop.signal);
    expect(details().open).toBe(true);
  });

  it("opens and loads a deferred citation disclosure when a term dagger is clicked", async () => {
    vi.useRealTimers();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          html: '<li id="gpa-term-1252" data-footnote tabindex="-1">Fall 2024</li>',
        }),
        { headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    HTMLElement.prototype.scrollIntoView = vi.fn();

    stop.abort();
    document.body.innerHTML = `
      <a id="term-cite" href="#gpa-term-1252">§</a>
      <details id="gpa-sources" data-sources-disclosure data-citation-prefix="gpa-term">
        <summary>Sources</summary>
        <ul class="citations-list" data-lazy-html="/courses/gxsj/citations.json?kind=gpa"></ul>
      </details>
    `;
    history.replaceState(null, "", "/courses/gxsj");
    stop = new AbortController();
    footnoteLinks(window, stop.signal);

    link("term-cite").click();
    const gpaDetails = document.getElementById(
      "gpa-sources",
    ) as HTMLDetailsElement;
    expect(gpaDetails.open).toBe(true);
    await vi.waitFor(() => {
      expect(document.activeElement?.id).toBe("gpa-term-1252");
    });

    history.replaceState(null, "", "/courses/gxsj");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(document.activeElement?.id).toBe("term-cite");
    vi.restoreAllMocks();
  });
});
