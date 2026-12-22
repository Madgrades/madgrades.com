// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { betaWelcomeKey } from "../../site/whats-new/whats-new-seen.ts";
import { watchPageCorner } from "./page-corner-controller.ts";

function setupCornerDom({
  welcome = true,
  extra = "",
} = {}): HTMLDialogElement {
  document.body.innerHTML = `
    <a
      class="page-corner"
      href="/whats-new"
      data-page-corner
      data-latest="2026-12-01"
      data-label="What's new"
      data-label-unseen="What's new, with updates you haven't seen"
      hidden
    >
      <span data-page-corner-dot hidden></span>
    </a>
    <dialog
      id="whats-new-peel"
      data-peel
      data-overlay-sheet
      data-mode="latest"
      ${welcome ? "data-welcome" : ""}
    ></dialog>
    ${extra}
  `;
  const peel = document.querySelector<HTMLDialogElement>("dialog[data-peel]");
  if (peel === null) {
    throw new Error("Missing peel dialog in test DOM.");
  }
  // jsdom lacks HTMLDialogElement.showModal/close.
  peel.showModal = vi.fn(() => {
    peel.setAttribute("open", "");
  });
  peel.close = vi.fn(() => {
    peel.removeAttribute("open");
    peel.dispatchEvent(new Event("close"));
  });
  return peel;
}

describe("watchPageCorner", () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the beta welcome on a quiet first visit", () => {
    const peel = setupCornerDom({ welcome: true });
    watchPageCorner();
    expect(peel.open).toBe(true);
    expect(peel.dataset.mode).toBe("welcome");
    expect(localStorage.getItem(betaWelcomeKey)).toBe("shown");
  });

  it("skips the beta welcome when another dialog is already open", () => {
    const peel = setupCornerDom({
      welcome: true,
      extra: `<dialog id="header-search" data-search-view open></dialog>`,
    });
    watchPageCorner();
    expect(peel.open).toBe(false);
    expect(localStorage.getItem(betaWelcomeKey)).toBeNull();
  });

  it("skips the beta welcome when the phone hero search sheet is already open", () => {
    const peel = setupCornerDom({
      welcome: true,
      extra: `<form class="search-box search-box-hero is-focused"></form>`,
    });
    watchPageCorner();
    expect(peel.open).toBe(false);
    expect(localStorage.getItem(betaWelcomeKey)).toBeNull();
  });

  it("skips the beta welcome on a phone when the visitor already tapped into search before hydration", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(max-width: 767px)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const peel = setupCornerDom({
      welcome: true,
      extra: `<form class="search-box search-box-hero"><input class="search-box-input" /></form>`,
    });
    const input = document.querySelector<HTMLInputElement>(".search-box-input");
    input?.focus();

    watchPageCorner();
    expect(peel.open).toBe(false);
    expect(localStorage.getItem(betaWelcomeKey)).toBeNull();
  });

  it("skips the beta welcome on desktop if the visitor has already typed in search", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const peel = setupCornerDom({
      welcome: true,
      extra: `<form class="search-box search-box-hero"><input class="search-box-input" /></form>`,
    });
    const input = document.querySelector<HTMLInputElement>(".search-box-input");
    if (input !== null) {
      input.value = "cs 577";
      input.focus();
    }

    watchPageCorner();
    expect(peel.open).toBe(false);
    expect(localStorage.getItem(betaWelcomeKey)).toBeNull();
  });

  it("still opens the beta welcome on desktop when an empty search box was auto-focused", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const peel = setupCornerDom({
      welcome: true,
      extra: `<form class="search-box search-box-hero"><input class="search-box-input" /></form>`,
    });
    const input = document.querySelector<HTMLInputElement>(".search-box-input");
    input?.focus();

    watchPageCorner();
    expect(peel.open).toBe(true);
    expect(localStorage.getItem(betaWelcomeKey)).toBe("shown");
  });
});
