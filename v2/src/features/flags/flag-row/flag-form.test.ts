// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchFlagForms } from "./flag-form.ts";

const row = (name: string) => `
  <form data-flag-form method="post" action="/labs#flag-${name}">
    <input type="hidden" name="flag" value="${name}">
    <input type="hidden" name="on" value="1">
    <button type="submit">Turn on</button>
  </form>`;

const reload = vi.fn();
const post = vi.fn<typeof fetch>();
const sendPlainForm = vi.fn();

/** This window with a `reload` the test can see. */
function fakeWindow(): Window {
  return {
    document,
    history: window.history,
    location: { reload },
  } as unknown as Window;
}

function press(name: string): void {
  document
    .querySelector<HTMLButtonElement>(
      `form[action$="#flag-${name}"] button[type="submit"]`,
    )
    ?.click();
}

beforeEach(() => {
  document.body.innerHTML = row("majors") + row("where-to-start");
  history.replaceState(null, "");
  vi.stubGlobal("fetch", post);
  HTMLFormElement.prototype.submit = sendPlainForm;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("watchFlagForms", () => {
  it("saves a press and reloads in place, with no history entry", async () => {
    post.mockResolvedValue({ type: "opaqueredirect" } as Response);
    const entries = history.length;
    watchFlagForms(fakeWindow());
    press("where-to-start");

    await vi.waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
    const body = post.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.toString()).toBe("flag=where-to-start&on=1");
    expect(history.length).toBe(entries);
    expect(sendPlainForm).not.toHaveBeenCalled();
  });

  it("ignores a second press until the page has reloaded", async () => {
    post.mockResolvedValue({ type: "opaqueredirect" } as Response);
    watchFlagForms(fakeWindow());
    press("majors");
    press("where-to-start");

    await vi.waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
    expect(post).toHaveBeenCalledOnce();
  });

  it("puts focus back on the pressed button after the reload, once", () => {
    history.replaceState({ flag: "where-to-start" }, "");
    watchFlagForms(fakeWindow());
    expect(document.activeElement?.closest("form")).toHaveAttribute(
      "action",
      "/labs#flag-where-to-start",
    );
    expect(history.state).toBeNull();
  });

  it.each([
    ["the server refuses it", () => post.mockResolvedValue(new Response())],
    ["the network fails", () => post.mockRejectedValue(new TypeError("off"))],
  ])("sends the plain form when %s", async (_, answer) => {
    answer();
    watchFlagForms(fakeWindow());
    press("majors");
    await vi.waitFor(() => {
      expect(sendPlainForm).toHaveBeenCalledOnce();
    });
    expect(reload).not.toHaveBeenCalled();
  });
});
