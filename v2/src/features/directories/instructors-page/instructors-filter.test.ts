// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  instructorsFilterUrl,
  watchInstructorsFilter,
} from "./instructors-filter.ts";

describe("instructorsFilterUrl", () => {
  it("sets query and drops letter, page, subject and instructor filters while keeping locale", () => {
    expect(
      instructorsFilterUrl(
        "https://madgrades.com/instructors?letter=M&page=2&subjects=266&instructors%5B0%5D=3024902&lang=zh-CN",
        "renault",
      ),
    ).toBe("/instructors?lang=zh-CN&query=renault");
    expect(
      instructorsFilterUrl(
        "https://madgrades.com/instructors?query=renault&page=2",
        "   ",
      ),
    ).toBe("/instructors");
  });
});

describe("watchInstructorsFilter", () => {
  let cleanup: (() => void) | undefined;

  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    vi.useRealTimers();
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "/instructors");
  });

  function mountDom() {
    window.history.replaceState(null, "", "/instructors");
    document.body.innerHTML = `
      <div class="instructors-directory">
        <form data-instructors-filter action="/instructors" method="get">
          <input id="instructor-search" name="query" value="" />
          <button type="submit">Search</button>
          <a href="/instructors" data-instructors-clear hidden>Clear</a>
        </form>
        <nav class="letters">
          <a class="letter-link" data-letter-all aria-current="page" href="/instructors">All</a>
          <a class="letter-link" href="/instructors?letter=M">M</a>
        </nav>
        <div data-instructors-results>
          <ol class="index"><li>DEFAULT ROW</li></ol>
        </div>
      </div>
    `;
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

  it("debounces input, aborts stale requests, replaces results in place and keeps focus", async () => {
    vi.useFakeTimers();
    mountDom();

    const calls: { url: string; signal: AbortSignal }[] = [];
    const resolvers: ((html: string | undefined) => void)[] = [];
    const loadHtml = vi.fn((url: string, signal: AbortSignal) => {
      calls.push({ url, signal });
      return new Promise<string | undefined>((resolve) => {
        resolvers.push(resolve);
      });
    });

    cleanup = watchInstructorsFilter({ debounceMs: 200, loadHtml });

    const form = requireEl("form[data-instructors-filter]", HTMLFormElement);
    const input = requireEl('input[name="query"]', HTMLInputElement);
    const results = requireEl("[data-instructors-results]", HTMLElement);
    const clear = requireEl("[data-instructors-clear]", HTMLAnchorElement);
    const allLink = requireEl("[data-letter-all]", HTMLAnchorElement);

    input.focus();
    input.value = "re";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(results.getAttribute("aria-busy")).toBe("true");
    expect(results.getAttribute("data-loading")).toBe("true");
    expect(form.getAttribute("data-loading")).toBe("true");
    vi.advanceTimersByTime(100);
    expect(loadHtml).not.toHaveBeenCalled();

    input.value = "ren";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(200);

    expect(loadHtml).toHaveBeenCalledTimes(1);
    expect(calls[0]?.url).toBe("/instructors?query=ren");
    expect(results.getAttribute("aria-busy")).toBe("true");
    expect(results.getAttribute("data-loading")).toBe("true");
    expect(form.getAttribute("data-loading")).toBe("true");

    // User keeps typing while the first request is still in flight.
    input.value = "renault";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(200);

    expect(loadHtml).toHaveBeenCalledTimes(2);
    expect(calls[0]?.signal.aborted).toBe(true);
    expect(calls[1]?.url).toBe("/instructors?query=renault");
    expect(results.getAttribute("aria-busy")).toBe("true");
    expect(results.getAttribute("data-loading")).toBe("true");
    expect(form.getAttribute("data-loading")).toBe("true");

    // Stale first response resolves after abort: must be ignored, loading stays on.
    resolvers[0]?.(
      `<div data-instructors-results><ol class="index"><li>STALE</li></ol></div>`,
    );
    await Promise.resolve();
    expect(results.textContent).not.toContain("STALE");
    expect(results.getAttribute("aria-busy")).toBe("true");
    expect(results.getAttribute("data-loading")).toBe("true");
    expect(form.getAttribute("data-loading")).toBe("true");

    // Active second response resolves.
    resolvers[1]?.(
      `<div data-instructors-results><ol class="index"><li>MARC RENAULT</li></ol></div>`,
    );
    await Promise.resolve();

    expect(results.textContent).toContain("MARC RENAULT");
    expect(results.getAttribute("aria-busy")).toBeNull();
    expect(results.getAttribute("data-loading")).toBeNull();
    expect(form.getAttribute("data-loading")).toBeNull();
    expect(document.activeElement).toBe(input);
    expect(window.location.search).toBe("?query=renault");
    expect(clear.hidden).toBe(false);
    expect(allLink.getAttribute("aria-current")).toBeNull();

    // Clear resets input, fetches /instructors, and keeps focus.
    clear.click();
    expect(loadHtml).toHaveBeenCalledTimes(3);
    expect(calls[2]?.url).toBe("/instructors");
    resolvers[2]?.(
      `<div data-instructors-results><ol class="index"><li>DEFAULT ROW</li></ol></div>`,
    );
    await Promise.resolve();

    expect(input.value).toBe("");
    expect(results.textContent).toContain("DEFAULT ROW");
    expect(window.location.search).toBe("");
    expect(clear.hidden).toBe(true);
    expect(allLink.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(input);
  });

  it("keeps current results intact and clears aria-busy if a fetch fails", async () => {
    vi.useFakeTimers();
    mountDom();

    const loadHtml = vi.fn(() => Promise.resolve(undefined));
    cleanup = watchInstructorsFilter({ debounceMs: 200, loadHtml });

    const form = requireEl("form[data-instructors-filter]", HTMLFormElement);
    const input = requireEl('input[name="query"]', HTMLInputElement);
    const results = requireEl("[data-instructors-results]", HTMLElement);

    input.value = "renault";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(200);
    await Promise.resolve();

    expect(results.textContent).toContain("DEFAULT ROW");
    expect(results.getAttribute("aria-busy")).toBeNull();
    expect(results.getAttribute("data-loading")).toBeNull();
    expect(form.getAttribute("data-loading")).toBeNull();
  });

  it("clears loading attributes when aborted by cleanup or reverting to current query", () => {
    vi.useFakeTimers();
    mountDom();

    let signal: AbortSignal | undefined;
    const loadHtml = vi.fn((_url: string, abortSignal: AbortSignal) => {
      signal = abortSignal;
      return new Promise<string | undefined>(() => undefined);
    });
    cleanup = watchInstructorsFilter({ debounceMs: 200, loadHtml });

    const form = requireEl("form[data-instructors-filter]", HTMLFormElement);
    const input = requireEl('input[name="query"]', HTMLInputElement);
    const results = requireEl("[data-instructors-results]", HTMLElement);

    input.value = "renault";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(200);
    expect(results.getAttribute("aria-busy")).toBe("true");
    expect(results.getAttribute("data-loading")).toBe("true");
    expect(form.getAttribute("data-loading")).toBe("true");

    // Reverting back to the initial query aborts the pending fetch and clears loading immediately.
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(signal?.aborted).toBe(true);
    expect(results.getAttribute("aria-busy")).toBeNull();
    expect(results.getAttribute("data-loading")).toBeNull();
    expect(form.getAttribute("data-loading")).toBeNull();

    // Cleanup while a fetch is pending also aborts and clears loading.
    input.value = "cai";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(200);
    expect(results.getAttribute("aria-busy")).toBe("true");
    cleanup();
    cleanup = undefined;
    expect(signal?.aborted).toBe(true);
    expect(results.getAttribute("aria-busy")).toBeNull();
    expect(results.getAttribute("data-loading")).toBeNull();
    expect(form.getAttribute("data-loading")).toBeNull();
  });
});
