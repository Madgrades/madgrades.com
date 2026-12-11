// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { openShareDrawer } from "./share-drawer-controller.ts";

afterEach(() => {
  delete window.analyticsEvent;
});

describe("share drawer analytics", () => {
  it("sends share_open once per opening and citation_copy per copy", async () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    document.body.innerHTML = `
      <dialog data-share-drawer>
        <details data-share-cite hidden><summary>Cite</summary>
          <button data-cite-copy="apa"><span data-cite-copy-label></span></button>
        </details>
      </dialog>`;
    const dialog = document.querySelector("dialog");
    if (dialog === null) {
      throw new Error("no drawer");
    }
    // jsdom has no modal dialogs; opening is all that matters here.
    dialog.showModal = () => {
      dialog.open = true;
    };
    openShareDrawer({
      url: "https://madgrades.com/courses/gxsj",
      citation: { kind: "course", title: "Introduction to Algorithms" },
    });
    // Opening again while open is the same drawer, not a second share.
    openShareDrawer({ url: "https://madgrades.com/courses/gxsj" });
    expect(analyticsEvent.mock.calls).toEqual([["share_open", {}]]);

    openShareDrawer({
      url: "https://madgrades.com/courses/gxsj",
      citation: { kind: "course", title: "Introduction to Algorithms" },
    });
    document
      .querySelector<HTMLButtonElement>('[data-cite-copy="apa"]')
      ?.click();
    await vi.waitFor(() => {
      expect(analyticsEvent.mock.calls).toEqual([
        ["share_open", {}],
        ["citation_copy", { citation_format: "apa" }],
      ]);
    });
  });
});
