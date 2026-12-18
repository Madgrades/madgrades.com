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
  guardCloseTap,
  isPageLoad,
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

/**
 * Wires one menu. `styles` is the shell's open-state CSS, which also draws
 * the phone sheet. `panel` is a menu's panel drawn outside its `<details>`
 * (the header's links, which show inline on wide screens), which counts as
 * part of the menu.
 */
export function watchOverlayMenu(
  menu: HTMLDetailsElement,
  styles: string,
  panel?: HTMLElement,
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
    // A menu that opens as a phone sheet holds the page still; one whose
    // panel stays in the page (the header's) must let it scroll.
    if (panel === undefined) {
      setPageHeld(menu.open);
    }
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
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!menu.open || !(target instanceof Element)) {
      return;
    }
    if (target.closest("[data-closes-sheet]") !== null) {
      guardCloseTap(event);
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
  };
  menu.addEventListener("click", onClick);
  panel?.addEventListener("click", onClick);
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (
      !menu.open ||
      !(target instanceof Element) ||
      menu.contains(target) ||
      panel?.contains(target) === true ||
      // Another menu's trigger: that menu takes this one's entry as it
      // opens (pushOverlayEntry), so closing here would go back twice.
      target.closest("[data-overlay-menu] > summary") !== null
    ) {
      return;
    }
    if (target.closest("a[href]") === null) {
      close(menu);
    }
  });
  // A page link outside the menu (the logo) takes the menu's entry, as one
  // inside it does; closing first would race the menu's own Back. On
  // window, so a link with its own handler (one that opens a sheet, which
  // takes the entry itself) goes first.
  addEventListener("click", (event) => {
    const target = event.target;
    const link =
      target instanceof Element
        ? target.closest<HTMLAnchorElement>("a[href]")
        : null;
    if (
      !menu.open ||
      link === null ||
      menu.contains(link) ||
      panel?.contains(link) === true
    ) {
      return;
    }
    if (
      !event.defaultPrevented &&
      isPageLoad(link, event) &&
      overlayEntryOnTop()
    ) {
      event.preventDefault();
      location.replace(link.href);
    } else {
      close(menu);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      close(menu);
      summary?.focus();
    }
  });
}
