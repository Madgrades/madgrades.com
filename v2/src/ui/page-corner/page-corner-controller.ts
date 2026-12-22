import {
  betaWelcomeKey,
  hasUnseen,
  readStored,
  seenEntryKey,
  shouldWelcome,
  writeStored,
} from "../../site/whats-new/whats-new-seen.ts";
import overlayCss from "../overlay-sheet/overlay-sheet-open.css?inline";
import {
  openOverlay,
  watchOverlay,
} from "../primitives/overlay/overlay-history.ts";
import cornerCss from "./page-corner.css?inline";

/** Which content the peel shows: the latest entries, or the beta welcome. */
type PeelMode = "latest" | "welcome";

/** A click that should follow the link as usual (new tab, download). */
function isModifiedClick(event: MouseEvent): boolean {
  return (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}

/**
 * Whether the visitor has already opened a popup or tapped into search
 * before the welcome script ran (for example on a slow first load).
 */
function isBusyForWelcome(): boolean {
  if (
    document.querySelector(
      "dialog[open], details[data-header-menu][open], .search-box-hero.is-focused",
    ) !== null
  ) {
    return true;
  }
  const active = document.activeElement;
  if (
    !(active instanceof HTMLInputElement) ||
    active.closest(".search-box") === null
  ) {
    return false;
  }
  const isPhone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 767px)").matches;
  return isPhone || active.value !== active.defaultValue;
}

/**
 * Wires the page corner: the unseen dot, opening the peel on a click, and
 * the one-time beta welcome. The peel draws its own frame (a page turning
 * from the corner), but opens, closes and takes its one history entry
 * through the overlay shell's controller, like every popup.
 */
export function watchPageCorner(): void {
  const corner =
    document.querySelector<HTMLAnchorElement>("[data-page-corner]");
  const peel = document.querySelector<HTMLDialogElement>("dialog[data-peel]");
  // Without <dialog> support the corner stays a link to /whats-new.
  if (
    corner === null ||
    peel === null ||
    typeof peel.showModal !== "function"
  ) {
    return;
  }
  const style = document.createElement("style");
  style.textContent = cornerCss;
  document.head.append(style);
  corner.hidden = false;
  const latest = corner.dataset.latest ?? "";
  const dot = corner.querySelector<HTMLElement>("[data-page-corner-dot]");

  const syncDot = (): void => {
    const unseen = hasUnseen(latest, readStored(seenEntryKey));
    if (dot !== null) {
      dot.hidden = !unseen;
    }
    const label = unseen ? corner.dataset.labelUnseen : corner.dataset.label;
    if (label !== undefined) {
      corner.setAttribute("aria-label", label);
    }
  };

  // Reading the full page counts as seeing the newest entry.
  if (document.querySelector("[data-whats-new-page]") !== null) {
    writeStored(seenEntryKey, latest);
  }
  syncDot();

  const open = (mode: PeelMode): void => {
    if (peel.open) {
      return;
    }
    peel.dataset.mode = mode;
    peel.setAttribute(
      "aria-labelledby",
      mode === "welcome" ? "peel-welcome-title" : "peel-title",
    );
    // The page turns from the corner wherever the header is now, and the
    // fold travels just past the page's far corner. Read once per open.
    const top = Math.max(0, corner.getBoundingClientRect().top);
    peel.style.setProperty("--peel-top", `${String(top)}px`);
    openOverlay(peel);
    const height = peel.getBoundingClientRect().height;
    peel.style.setProperty(
      "--peel-reach",
      `${String(Math.ceil(height) + 80)}px`,
    );
    corner.setAttribute("aria-expanded", "true");
    writeStored(seenEntryKey, latest);
    syncDot();
  };

  corner.addEventListener("click", (event) => {
    if (isModifiedClick(event)) {
      return;
    }
    event.preventDefault();
    open("latest");
  });
  // Escape, the close button, a tap outside the page and Back.
  watchOverlay(peel, overlayCss);
  peel.addEventListener("close", () => {
    corner.setAttribute("aria-expanded", "false");
    corner.focus({ preventScroll: true });
  });

  addEventListener("pageshow", syncDot);

  if (
    shouldWelcome(
      peel.dataset.welcome !== undefined,
      readStored(betaWelcomeKey),
    ) &&
    !isBusyForWelcome()
  ) {
    // Remembered as soon as it shows, so it never opens a second time even
    // if the visitor leaves without closing it.
    writeStored(betaWelcomeKey, "shown");
    open("welcome");
  }
}
