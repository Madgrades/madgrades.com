/**
 * Anchored menus (a `<details data-overlay-menu>` with its panel marked
 * `data-overlay-menu-panel`): a dropdown on wide screens and a bottom sheet
 * on phones, which work as plain disclosures without JavaScript. With it,
 * each open menu takes one history entry through the overlay controller,
 * so Back closes it, and a choice made in it replaces that entry (a link
 * marked `data-overlay-reload`, which comes back to this page, replaces
 * the page's own entry instead). Escape, the close button
 * (`data-closes-sheet`) and a tap outside close it too.
 */
import {
  ensureSheetStyles,
  overlayEntryOnTop,
  pushOverlayEntry,
  releaseOverlayEntry,
  replacePageAfterOverlay,
  setOverlayStyles,
  setPageHeld,
  trackPopup,
} from "./overlay-history.ts";

let menuCount = 0;

/**
 * Closes a menu. Focus goes back to its trigger only when it was inside
 * the menu, so a tap on another control outside keeps its focus.
 */
function close(menu: HTMLDetailsElement): void {
  if (!menu.open) {
    return;
  }
  const hadFocus = menu.contains(document.activeElement);
  menu.open = false;
  if (hadFocus) {
    menu.querySelector<HTMLElement>(":scope > summary")?.focus();
  }
}

/** A plain click on a link that loads a page in this tab. */
function isPageLoad(link: HTMLAnchorElement, event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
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
  const prepare = () => {
    ensureSheetStyles();
    if (untitled) {
      heading.textContent = summary?.textContent.trim() ?? "";
    }
  };
  // Before the menu opens, so the phone sheet never draws as a dropdown
  // for a frame.
  summary?.addEventListener("click", () => {
    if (!menu.open) {
      prepare();
    }
  });
  menu.addEventListener("toggle", () => {
    setPageHeld(menu.open);
    if (menu.open) {
      // Also for a menu opened another way, such as find in page.
      prepare();
      pushOverlayEntry(menu.id);
    } else {
      if (untitled) {
        heading.textContent = "";
      }
      releaseOverlayEntry(menu.id);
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
    if (link === null || event.defaultPrevented) {
      return;
    }
    if (!isPageLoad(link, event) || !overlayEntryOnTop()) {
      // An email, a new tab or a modified click: the menu has done its job.
      close(menu);
    } else if (link.dataset.overlayReload !== undefined) {
      event.preventDefault();
      replacePageAfterOverlay(link.href);
    } else {
      // The chosen page takes the menu's entry, so Back goes to the page
      // before, not to the menu.
      event.preventDefault();
      location.replace(link.href);
    }
  });
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (
      !menu.open ||
      !(target instanceof Element) ||
      menu.contains(target) ||
      // Another menu's trigger: that menu takes this one's entry as it
      // opens (pushOverlayEntry), so closing here would go back twice.
      target.closest("[data-overlay-menu] > summary") !== null
    ) {
      return;
    }
    close(menu);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      close(menu);
      summary?.focus();
    }
  });
}
