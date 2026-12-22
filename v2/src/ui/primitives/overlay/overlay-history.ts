/**
 * The one controller for popups drawn by the overlay shell
 * (`dialog[data-overlay-sheet]`, from `ui/overlay-sheet/`). Each open popup
 * gets one history entry, so one Back closes it and the next leaves the
 * page (CLAUDE.md, UI rule 2). A choice made inside it replaces that entry
 * (`overlayEntryOnTop` tells forms and islands to), so it never costs a
 * Back. Framework-free, so islands drawn inside a shell use it too.
 */

interface OverlayState {
  readonly overlay: string;
}

function isOverlayState(state: unknown): state is OverlayState {
  return (
    typeof state === "object" &&
    state !== null &&
    typeof (state as Partial<OverlayState>).overlay === "string"
  );
}

/** The popup whose history entry is the current one, if any. */
export function overlayInState(state: unknown): string | undefined {
  return isOverlayState(state) ? state.overlay : undefined;
}

function overlays(): readonly HTMLDialogElement[] {
  return [
    ...document.querySelectorAll<HTMLDialogElement>(
      "dialog[data-overlay-sheet]",
    ),
  ];
}

/** A popup that isn't a dialog, such as an anchored menu (overlay-menu.ts). */
export interface TrackedPopup {
  readonly id: string;
  readonly isOpen: () => boolean;
  readonly close: () => void;
}

const trackedPopups = new Set<TrackedPopup>();

/** Whether a popup is open on its own history entry. */
export function overlayEntryOnTop(): boolean {
  const id = overlayInState(history.state);
  return (
    id !== undefined &&
    (overlays().some((s) => s.id === id && s.open) ||
      [...trackedPopups].some((p) => p.id === id && p.isOpen()))
  );
}

/**
 * Gives a popup that isn't a dialog the same contract: Back closes it, and
 * a choice made in it replaces its entry (`overlayEntryOnTop`). It calls
 * `pushOverlayEntry` as it opens.
 */
export function trackPopup(popup: TrackedPopup): void {
  watchPage();
  trackedPopups.add(popup);
}

/**
 * The opened popup's own history entry, so one Back closes it. A popup
 * opened over an open menu takes the menu's entry and closes it, so the
 * two never stack (one Back closes one popup, and none is left behind).
 */
export function pushOverlayEntry(id: string): void {
  recentCloseTap = undefined;
  if (backPending) {
    // A closed popup's Back hasn't landed yet: push once it has, or the
    // Back would take this popup's entry instead.
    queuedEntry = id;
    return;
  }
  const current = overlayInState(history.state);
  if (current === id) {
    return;
  }
  // The menu may already be closing in this same tap, before its own
  // toggle gives the entry back: take the entry either way.
  const below = [...trackedPopups].find((popup) => popup.id === current);
  if (below !== undefined) {
    history.replaceState({ overlay: id } satisfies OverlayState, "");
    below.close();
    return;
  }
  // Not a client-side navigation: the URL stays the same.
  // eslint-disable-next-line no-restricted-syntax
  history.pushState({ overlay: id } satisfies OverlayState, "");
}

/**
 * Gives back a popup's entry when it closed some other way than Back
 * (Escape, a tap, a choice), so Back never stops at a popup that is gone.
 */
export function releaseOverlayEntry(id: string): void {
  if (overlayInState(history.state) === id) {
    backPending = true;
    history.back();
  }
}

/** A Back from `releaseOverlayEntry` that hasn't landed yet. */
let backPending = false;
/** A popup opened while that Back was on its way, waiting for its entry. */
let queuedEntry: string | undefined;

function onPopState(): void {
  if (backPending) {
    backPending = false;
    const id = queuedEntry;
    queuedEntry = undefined;
    if (id !== undefined) {
      pushOverlayEntry(id);
      return;
    }
  }
  syncWithHistory();
}

/**
 * Loads `href` in place of the page's own entry once the open popup's
 * entry is gone: for a choice that saves a setting and comes back to this
 * page, so Back goes to the page before, not to this page again.
 */
export function replacePageAfterOverlay(href: string): void {
  addEventListener(
    "popstate",
    () => {
      location.replace(href);
    },
    { once: true },
  );
  history.back();
}

/** Holds the page still behind a phone sheet (overlay-sheet-open.css). */
export function setPageHeld(held: boolean): void {
  if (held) {
    document.documentElement.classList.add(openClass);
  } else if (!overlays().some((sheet) => sheet.open)) {
    document.documentElement.classList.remove(openClass);
  }
}

const openClass = "overlay-sheet-open";

/**
 * Keeps an open phone sheet sized and positioned inside the visual
 * viewport so the on-screen keyboard never covers its options or bottom
 * actions.
 */
function bindSheetViewport(sheet: HTMLDialogElement): () => void {
  const apply = () => {
    const vv = window.visualViewport;
    const height = vv?.height ?? window.innerHeight;
    const offsetTop = vv?.offsetTop ?? 0;
    const bottom = Math.max(
      0,
      Math.round(window.innerHeight - (height + offsetTop)),
    );
    sheet.style.setProperty(
      "--sheet-vv-height",
      `${String(Math.round(height))}px`,
    );
    sheet.style.setProperty("--sheet-vv-bottom", `${String(bottom)}px`);
  };
  document.documentElement.classList.add(openClass);
  apply();
  window.visualViewport?.addEventListener("resize", apply);
  window.visualViewport?.addEventListener("scroll", apply);
  window.addEventListener("resize", apply);
  return () => {
    window.visualViewport?.removeEventListener("resize", apply);
    window.visualViewport?.removeEventListener("scroll", apply);
    window.removeEventListener("resize", apply);
    sheet.style.removeProperty("--sheet-vv-height");
    sheet.style.removeProperty("--sheet-vv-bottom");
    if (!overlays().some((s) => s.open)) {
      document.documentElement.classList.remove(openClass);
    }
  };
}

const viewportCleanups = new WeakMap<HTMLDialogElement, () => void>();

/** The shell's open-state CSS (overlay-sheet-open.css), handed over by
 * `watchOverlay` or `setOverlayStyles`. */
let openStyles = "";

/** Hands over the shell's open-state CSS for popups that aren't dialogs. */
export function setOverlayStyles(styles: string): void {
  openStyles = styles;
}

/**
 * Adds the open state's styles as the first popup opens: every page with a
 * shell would otherwise carry them in its 20 KB CSS budget.
 */
export function ensureSheetStyles(): void {
  if (
    openStyles === "" ||
    document.querySelector("style[data-overlay-sheet-styles]") !== null
  ) {
    return;
  }
  const style = document.createElement("style");
  style.dataset.overlaySheetStyles = "";
  style.textContent = openStyles;
  document.head.append(style);
}

export interface OpenOptions {
  /** A picker field to scroll to and focus (`data-picker-field`). */
  readonly focusPicker?: string | undefined;
  /** A heading for this opening, in place of the shell's own. */
  readonly title?: string | undefined;
}

/** Opens a shell popup on its own history entry. */
export function openOverlay(
  sheet: HTMLDialogElement,
  { focusPicker, title }: OpenOptions = {},
): void {
  if (sheet.open) {
    return;
  }
  if (title !== undefined) {
    const heading = sheet.querySelector("[data-overlay-title]");
    if (heading !== null) {
      heading.textContent = title;
    }
  }
  if (focusPicker !== undefined && focusPicker !== "") {
    sheet.dataset.activePicker = focusPicker;
  } else {
    delete sheet.dataset.activePicker;
  }
  ensureSheetStyles();
  sheet.showModal();
  viewportCleanups.get(sheet)?.();
  viewportCleanups.set(sheet, bindSheetViewport(sheet));
  if (focusPicker !== undefined && focusPicker !== "") {
    const field = sheet.querySelector<HTMLElement>(
      `[data-picker-field="${focusPicker}"]`,
    );
    field?.scrollIntoView({ block: "nearest" });
    const input = field?.querySelector<HTMLInputElement>(
      `input[role="combobox"]`,
    );
    if (input !== null && input !== undefined) {
      input.focus();
      input.click();
    }
  }
  // The popup's own entry, so Back closes it (CLAUDE.md, UI rule 2).
  pushOverlayEntry(sheet.id);
}

/**
 * Closes a popup, through Back when it holds the current entry. Back is
 * asynchronous, so a second Escape or tap before it lands is ignored
 * rather than going back a page.
 */
export function requestOverlayClose(sheet: HTMLDialogElement): void {
  if (sheet.dataset.closing !== undefined) {
    return;
  }
  if (overlayInState(history.state) === sheet.id) {
    sheet.dataset.closing = "";
    history.back();
  } else {
    sheet.close();
  }
}

/**
 * Escape in a combobox whose list is already closed. A search field takes
 * Escape to clear itself, and the field has to prevent that, which also
 * stops the dialog's own cancel; so the popup around it closes here, as
 * Escape anywhere else in it would. Says whether there was one to close.
 */
export function closeOverlayAround(field: Element): boolean {
  const sheet = field.closest<HTMLDialogElement>("dialog[data-overlay-sheet]");
  if (sheet?.open !== true) {
    return false;
  }
  requestOverlayClose(sheet);
  return true;
}

/** Closes every popup the current history entry doesn't hold open. */
function syncWithHistory(): void {
  const id = overlayInState(history.state);
  for (const sheet of overlays()) {
    if (sheet.open && sheet.id !== id) {
      sheet.close();
    }
  }
  for (const popup of trackedPopups) {
    if (popup.isOpen() && popup.id !== id) {
      popup.close();
    }
  }
}

/** A plain click on a link that loads a page in this tab. */
export function isPageLoad(
  link: HTMLAnchorElement,
  event: MouseEvent,
): boolean {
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
 * Loads a page chosen in a popup (`from` is inside it) in place of the
 * popup's entry, so Back goes to the page before, not to the popup.
 */
export function loadPage(href: string, from: Element): void {
  if (
    from.closest("dialog[data-overlay-sheet][open]") !== null &&
    overlayEntryOnTop()
  ) {
    location.replace(href);
  } else {
    location.assign(href);
  }
}

/** The URL a GET submission of `form` loads. */
export function formSubmissionUrl(form: HTMLFormElement): string {
  const url = new URL(form.action);
  const fields = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === "string") {
      fields.append(key, value);
    }
  }
  url.search = fields.toString();
  return url.href;
}

let pageWatched = false;

const doubleTapWindowMs = 400;
const doubleTapRadiusPx = 24;

interface CloseTap {
  readonly x: number;
  readonly y: number;
  readonly until: number;
}

let recentCloseTap: CloseTap | undefined;

/**
 * Remembers the pointer click that closed a popup so a stray second tap
 * on the same spot (a double tap on the close button or backdrop) cannot
 * fall through to whatever sits underneath once the popup is gone.
 */
export function guardCloseTap(event: MouseEvent): void {
  if (event.detail === 0) {
    return;
  }
  recentCloseTap = {
    x: event.clientX,
    y: event.clientY,
    until: Date.now() + doubleTapWindowMs,
  };
}

function consumeStrayCloseTap(event: MouseEvent): void {
  if (recentCloseTap === undefined || event.detail === 0) {
    return;
  }
  if (Date.now() > recentCloseTap.until) {
    recentCloseTap = undefined;
    return;
  }
  if (
    Math.hypot(
      event.clientX - recentCloseTap.x,
      event.clientY - recentCloseTap.y,
    ) <= doubleTapRadiusPx
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  recentCloseTap = undefined;
}

/** The listeners every page with popups needs once. */
function watchPage(): void {
  if (pageWatched) {
    return;
  }
  pageWatched = true;
  document.addEventListener("click", consumeStrayCloseTap, { capture: true });
  // A reload on a popup's entry starts with it closed; drop the stale
  // entry's state so opening it again pushes one fresh entry.
  if (overlayInState(history.state) !== undefined) {
    history.replaceState(null, "");
  }
  // A GET form sent from an open popup takes its entry, so Back goes to
  // the page before, not to the popup. Forms that send themselves (the
  // course filters) have already prevented the default by now.
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (
      !event.defaultPrevented &&
      form instanceof HTMLFormElement &&
      form.method === "get" &&
      form.closest("dialog[data-overlay-sheet][open]") !== null &&
      overlayEntryOnTop()
    ) {
      event.preventDefault();
      location.replace(formSubmissionUrl(form));
    }
  });
  // So does a page link chosen in one; on window, after the links' own
  // handlers (the leave-site confirmation) have had their say.
  addEventListener("click", (event) => {
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]")
        : null;
    if (
      !event.defaultPrevented &&
      link !== null &&
      isPageLoad(link, event) &&
      link.closest("dialog[data-overlay-sheet][open]") !== null &&
      overlayEntryOnTop()
    ) {
      event.preventDefault();
      location.replace(link.href);
    }
  });
  addEventListener("popstate", onPopState);
  // Back from the next page restores this one as it was left.
  addEventListener("pageshow", syncWithHistory);
}

/**
 * Wires one popup: its close buttons (`data-closes-sheet`), Escape, a tap
 * on the backdrop, and its history entry when something else closes it,
 * such as a `<form method="dialog">` button. For a popup that draws its
 * own frame (the What's new peel); OverlaySheet's are wired by
 * `watchOverlays`. `styles` is the shell's open-state CSS, added when the
 * first popup opens, which also styles the shared close button.
 */
export function watchOverlay(sheet: HTMLDialogElement, styles: string): void {
  openStyles = styles;
  // A popup an island opened before this ran gets its styles now.
  if (sheet.open) {
    ensureSheetStyles();
  }
  watchPage();
  sheet.addEventListener("close", () => {
    // A Back already on its way takes the entry; a second would leave
    // the page.
    const goingBack = sheet.dataset.closing !== undefined;
    delete sheet.dataset.closing;
    delete sheet.dataset.activePicker;
    viewportCleanups.get(sheet)?.();
    viewportCleanups.delete(sheet);
    // Closed without Back: take its entry off too, so Back never stops
    // at a popup that is gone.
    if (!goingBack && overlayInState(history.state) === sheet.id) {
      history.back();
    }
  });
  for (const button of sheet.querySelectorAll<HTMLButtonElement>(
    "[data-closes-sheet]",
  )) {
    button.addEventListener("click", (event) => {
      guardCloseTap(event);
      requestOverlayClose(sheet);
    });
  }
  // Escape.
  sheet.addEventListener("cancel", (event) => {
    event.preventDefault();
    requestOverlayClose(sheet);
  });
  // A tap on the backdrop, outside the sheet's box. A tap on the sheet's
  // own empty space also targets the dialog, and must not close it (the
  // full-screen header search is all sheet).
  sheet.addEventListener("click", (event) => {
    if (event.target !== sheet) {
      return;
    }
    const box = sheet.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    ) {
      guardCloseTap(event);
      requestOverlayClose(sheet);
    }
  });
}

/**
 * Wires up OverlaySheet's popups on this page and their open buttons.
 * `styles` is the shell's open-state CSS, added when the first one opens.
 */
export function watchOverlays(styles: string): void {
  for (const sheet of document.querySelectorAll<HTMLDialogElement>(
    "dialog.overlay-sheet",
  )) {
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      `[data-opens-sheet="${sheet.id}"]`,
    )) {
      button.addEventListener("click", () => {
        openOverlay(sheet, { focusPicker: button.dataset.focusPicker });
      });
    }
    watchOverlay(sheet, styles);
  }
}
