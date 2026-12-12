/**
 * Anchored menus (a `<details data-overlay-menu>` with its panel marked
 * `data-overlay-menu-panel`): a dropdown on wide screens and a bottom sheet
 * on phones, which work as plain disclosures without JavaScript. With it,
 * each open menu takes one history entry through the overlay controller,
 * so Back closes it, and a choice made in it replaces that entry (a link
 * marked `data-overlay-reload`, which comes back to this page, replaces
 * the page's own entry instead). Escape,
 * the close button (`data-closes-sheet`) and a tap outside close it too.
 */
import {
  ensureSheetStyles,
  overlayEntryOnTop,
  overlayInState,
  pushOverlayEntry,
  setOverlayStyles,
  trackPopup,
} from "./overlay-history.ts";

let menuCount = 0;

function close(menu: HTMLDetailsElement): void {
  if (!menu.open) {
    return;
  }
  menu.open = false;
  menu.querySelector<HTMLElement>(":scope > summary")?.focus();
}

/** A link that loads a page in this tab, which should take the entry. */
function isPageLink(link: HTMLAnchorElement): boolean {
  return (
    (link.target === "" || link.target === "_self") &&
    (link.protocol === "http:" || link.protocol === "https:") &&
    !link.hasAttribute("download")
  );
}

/**
 * Wires one menu. `styles` is the shell's open-state CSS, which also draws
 * the phone sheet.
 */
export function watchOverlayMenu(
  menu: HTMLDetailsElement,
  styles: string,
): void {
  setOverlayStyles(styles);
  if (menu.id === "") {
    menuCount += 1;
    menu.id = `overlay-menu-${String(menuCount)}`;
  }
  trackPopup({
    id: menu.id,
    isOpen: () => menu.open,
    close: () => {
      close(menu);
    },
  });
  const summary = menu.querySelector<HTMLElement>(":scope > summary");
  // A sheet without its own title repeats the trigger's words, added as
  // it opens so the closed page doesn't carry them twice.
  const heading = menu.querySelector("[data-overlay-menu-head] h2");
  const untitled = heading !== null && heading.textContent.trim() === "";
  // Before the menu opens, so the phone sheet never draws as a dropdown
  // for a frame.
  summary?.addEventListener("click", () => {
    ensureSheetStyles();
    if (untitled && !menu.open) {
      heading.textContent = summary.textContent.trim();
    }
  });
  menu.addEventListener("toggle", () => {
    // The page behind a phone sheet holds still (overlay-sheet-open.css).
    document.documentElement.classList.toggle("overlay-sheet-open", menu.open);
    if (untitled && !menu.open) {
      heading.textContent = "";
    }
    if (menu.open) {
      pushOverlayEntry(menu.id);
    } else if (overlayInState(history.state) === menu.id) {
      // Closed by Escape, a tap or a choice: take its entry off too, so
      // Back never stops at a menu that is gone.
      history.back();
    }
  });
  menu.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    if (target.closest("[data-closes-sheet]") !== null) {
      close(menu);
      return;
    }
    const link = target.closest<HTMLAnchorElement>("a[href]");
    if (link === null || event.defaultPrevented || event.button !== 0) {
      return;
    }
    if (
      isPageLink(link) &&
      overlayEntryOnTop() &&
      link.dataset.overlayReload !== undefined
    ) {
      // A choice that saves a setting and comes back to this page (the
      // timeframe): it replaces this page's own entry once the menu's is
      // gone, so Back goes to the page before, not to this page again.
      event.preventDefault();
      addEventListener(
        "popstate",
        () => {
          location.replace(link.href);
        },
        { once: true },
      );
      history.back();
    } else if (isPageLink(link) && overlayEntryOnTop()) {
      // The chosen page takes the menu's entry, so Back goes to the page
      // before, not to the menu.
      event.preventDefault();
      location.replace(link.href);
    } else {
      // An email or a new tab: the menu has done its job.
      close(menu);
    }
  });
  document.addEventListener("click", (event) => {
    if (
      menu.open &&
      event.target instanceof Node &&
      !menu.contains(event.target)
    ) {
      close(menu);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      close(menu);
    }
  });
}
