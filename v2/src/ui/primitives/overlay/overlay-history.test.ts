// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { overlayInState, watchOverlay } from "./overlay-history.ts";
import { watchOverlayMenu } from "./overlay-menu.ts";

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
    vi.useRealTimers();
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

  function pointerClick(
    target: Element,
    x: number,
    y: number,
    detail = 1,
  ): MouseEvent {
    const event = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      detail,
    });
    target.dispatchEvent(event);
    return event;
  }

  function openPopupWithCloseButton(id: string): {
    sheet: HTMLDialogElement;
    closeButton: HTMLButtonElement;
  } {
    const sheet = document.createElement("dialog");
    sheet.id = id;
    sheet.setAttribute("data-overlay-sheet", "");
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.setAttribute("data-closes-sheet", "");
    sheet.append(closeButton);
    document.body.append(sheet);
    watchOverlay(sheet, "");
    vi.spyOn(history, "state", "get").mockReturnValue({ overlay: id });
    vi.spyOn(history, "back").mockImplementation(() => undefined);
    return { sheet, closeButton };
  }

  it("ignores a stray second tap on the page under the close button", () => {
    vi.useFakeTimers();
    const { closeButton } = openPopupWithCloseButton("search-filters");
    const under = document.createElement("a");
    under.href = "/courses/enof";
    const onUnderClick = vi.fn();
    under.addEventListener("click", onUnderClick);
    document.body.append(under);

    pointerClick(closeButton, 340, 180, 1);
    vi.advanceTimersByTime(30);
    const secondTap = pointerClick(under, 342, 182, 2);

    expect(secondTap.defaultPrevented).toBe(true);
    expect(onUnderClick).not.toHaveBeenCalled();
  });

  it("allows an immediate click elsewhere on the page after closing", () => {
    vi.useFakeTimers();
    const { closeButton } = openPopupWithCloseButton("search-filters");
    const elsewhere = document.createElement("button");
    const onClick = vi.fn();
    elsewhere.addEventListener("click", onClick);
    document.body.append(elsewhere);

    pointerClick(closeButton, 340, 180, 1);
    vi.advanceTimersByTime(30);
    const next = pointerClick(elsewhere, 120, 400, 1);

    expect(next.defaultPrevented).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("allows a click at the same spot after the double-tap window passes", () => {
    vi.useFakeTimers();
    const { closeButton } = openPopupWithCloseButton("search-filters");
    const under = document.createElement("button");
    const onClick = vi.fn();
    under.addEventListener("click", onClick);
    document.body.append(under);

    pointerClick(closeButton, 340, 180, 1);
    vi.advanceTimersByTime(500);
    const later = pointerClick(under, 340, 180, 1);

    expect(later.defaultPrevented).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("ignores a stray second tap under a menu's close button", () => {
    vi.useFakeTimers();
    const menu = document.createElement("details");
    menu.id = "timeframe-menu";
    menu.open = true;
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.setAttribute("data-closes-sheet", "");
    menu.append(closeButton);
    const under = document.createElement("a");
    under.href = "/courses/enof";
    const onUnderClick = vi.fn();
    under.addEventListener("click", onUnderClick);
    document.body.append(menu, under);
    watchOverlayMenu(menu, "");
    vi.spyOn(history, "back").mockImplementation(() => undefined);

    pointerClick(closeButton, 340, 180, 1);
    expect(menu.open).toBe(false);
    vi.advanceTimersByTime(30);
    const secondTap = pointerClick(under, 340, 180, 2);

    expect(secondTap.defaultPrevented).toBe(true);
    expect(onUnderClick).not.toHaveBeenCalled();
  });
});
