/**
 * Opens and closes filter sheets (`dialog[data-filter-sheet]`) with one
 * history entry each, so one Back closes the open sheet and the next leaves
 * the page. A choice made inside the sheet replaces that entry
 * (`sheetEntryOnTop` tells the filter forms to), so it never costs a Back.
 */

interface SheetState {
  readonly filterSheet: string;
}

function isSheetState(state: unknown): state is SheetState {
  return (
    typeof state === "object" &&
    state !== null &&
    typeof (state as Partial<SheetState>).filterSheet === "string"
  );
}

/** The sheet whose history entry is the current one, if any. */
export function sheetInState(state: unknown): string | undefined {
  return isSheetState(state) ? state.filterSheet : undefined;
}

function sheets(): readonly HTMLDialogElement[] {
  return [
    ...document.querySelectorAll<HTMLDialogElement>(
      "dialog[data-filter-sheet]",
    ),
  ];
}

/** Whether a sheet is open on its own history entry. */
export function sheetEntryOnTop(): boolean {
  const id = sheetInState(history.state);
  return id !== undefined && sheets().some((s) => s.id === id && s.open);
}

const openClass = "filter-sheet-open";

/**
 * Keeps an open phone filter sheet sized and positioned inside the visual
 * viewport so the on-screen keyboard never covers its options or bottom actions.
 */
function bindSheetViewport(sheet: HTMLDialogElement): () => void {
  const apply = () => {
    const vv = window.visualViewport;
    const height = vv?.height ?? window.innerHeight;
    const offsetTop = vv?.offsetTop ?? 0;
    const bottom = Math.max(0, Math.round(window.innerHeight - (height + offsetTop)));
    sheet.style.setProperty("--sheet-vv-height", `${String(Math.round(height))}px`);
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
    if (!sheets().some((s) => s.open)) {
      document.documentElement.classList.remove(openClass);
    }
  };
}

const viewportCleanups = new WeakMap<HTMLDialogElement, () => void>();

function open(sheet: HTMLDialogElement, focusPicker?: string): void {
  if (sheet.open) {
    return;
  }
  if (focusPicker !== undefined && focusPicker !== "") {
    sheet.dataset.activePicker = focusPicker;
  } else {
    delete sheet.dataset.activePicker;
  }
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
  // The popup's own entry, so Back closes it (CLAUDE.md, UI rule 2), not
  // a client-side navigation: the URL stays the same.
  // eslint-disable-next-line no-restricted-syntax
  history.pushState({ filterSheet: sheet.id } satisfies SheetState, "");
}

/** Closes through Back when the sheet holds the current entry. */
function requestClose(sheet: HTMLDialogElement): void {
  if (sheetInState(history.state) === sheet.id) {
    history.back();
  } else {
    sheet.close();
  }
}

/** Closes every sheet the current history entry doesn't hold open. */
function syncWithHistory(): void {
  const id = sheetInState(history.state);
  for (const sheet of sheets()) {
    if (sheet.open && sheet.id !== id) {
      sheet.close();
    }
  }
}

/** The URL a GET submission of `form` loads. */
function getUrl(form: HTMLFormElement): string {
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

/** Wires up the filter sheets on this page and their open buttons. */
export function watchFilterSheets(): void {
  // A reload on a sheet's entry starts with the sheet closed; drop the
  // stale entry's state so opening it again pushes one fresh entry.
  if (sheetInState(history.state) !== undefined) {
    history.replaceState(null, "");
  }
  for (const sheet of sheets()) {
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      `[data-opens-sheet="${sheet.id}"]`,
    )) {
      button.addEventListener("click", () => {
        open(sheet, button.dataset.focusPicker);
      });
    }
    sheet.addEventListener("close", () => {
      delete sheet.dataset.activePicker;
      viewportCleanups.get(sheet)?.();
      viewportCleanups.delete(sheet);
    });
    for (const button of sheet.querySelectorAll<HTMLButtonElement>(
      "[data-closes-sheet]",
    )) {
      button.addEventListener("click", () => {
        requestClose(sheet);
      });
    }
    // Escape.
    sheet.addEventListener("cancel", (event) => {
      event.preventDefault();
      requestClose(sheet);
    });
    // A tap on the backdrop, outside the sheet's box.
    sheet.addEventListener("click", (event) => {
      if (event.target === sheet) {
        requestClose(sheet);
      }
    });
  }
  // A GET form sent from an open sheet takes the sheet's entry, so Back
  // goes to the page before, not to the sheet. Forms that send themselves
  // (the course filters) have already prevented the default by now.
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (
      !event.defaultPrevented &&
      form instanceof HTMLFormElement &&
      form.method === "get" &&
      form.closest("dialog[data-filter-sheet]") !== null &&
      sheetEntryOnTop()
    ) {
      event.preventDefault();
      location.replace(getUrl(form));
    }
  });
  addEventListener("popstate", syncWithHistory);
  // Back from the next page restores this one as it was left.
  addEventListener("pageshow", syncWithHistory);
}
