// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { overlayInState, watchOverlay } from "./overlay-history.ts";

describe("overlayInState", () => {
  it("names the popup an overlay entry holds", () => {
    expect(overlayInState({ overlay: "course-filters" })).toBe(
      "course-filters",
    );
  });

  it("is undefined for any other entry", () => {
    expect(overlayInState(null)).toBeUndefined();
    expect(overlayInState({})).toBeUndefined();
    expect(overlayInState({ overlay: 1 })).toBeUndefined();
    expect(overlayInState("course-filters")).toBeUndefined();
  });
});

describe("watchOverlay", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  /** A popup that holds the current history entry, as if just opened. */
  function openPopup(id: string): HTMLDialogElement {
    const sheet = document.createElement("dialog");
    sheet.id = id;
    sheet.setAttribute("data-overlay-sheet", "");
    document.body.append(sheet);
    watchOverlay(sheet, "");
    vi.spyOn(history, "state", "get").mockReturnValue({ overlay: id });
    return sheet;
  }

  it("gives back the entry of a popup closed without Back", () => {
    const sheet = openPopup("leave-site");
    const back = vi.spyOn(history, "back").mockImplementation(() => undefined);
    // A <form method="dialog"> button closes the dialog itself.
    sheet.dispatchEvent(new Event("close"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("doesn't go back again when a Back is already on its way", () => {
    const sheet = openPopup("share-drawer");
    const back = vi.spyOn(history, "back").mockImplementation(() => undefined);
    // Escape or the close button started a Back that hasn't landed yet.
    sheet.dataset.closing = "";
    sheet.dispatchEvent(new Event("close"));
    expect(back).not.toHaveBeenCalled();
  });
});
