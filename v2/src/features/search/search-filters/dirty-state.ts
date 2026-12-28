/**
 * Tracks whether a search filter form has unapplied changes compared to its
 * initial server-rendered state, setting `data-dirty="true" | "false"` on the
 * form so CSS can highlight the sticky Apply filters bar when changes are
 * pending.
 */

function serializeForm(form: HTMLFormElement): string {
  const entries: string[] = [];
  for (const [key, value] of new FormData(form).entries()) {
    if (typeof value === "string") {
      entries.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  }
  entries.sort();
  return entries.join("&");
}

/**
 * Watches `form` for radio/checkbox changes and hidden-input additions or
 * removals (from EntitySelect islands) and updates `form.dataset.dirty`.
 * Returns a cleanup callback for tests.
 */
export function wireSearchFilterDirtyState(form: HTMLFormElement): () => void {
  const initial = serializeForm(form);
  const update = () => {
    form.dataset.dirty = serializeForm(form) === initial ? "false" : "true";
  };

  update();
  form.addEventListener("change", update);
  form.addEventListener("reset", () => {
    queueMicrotask(update);
  });

  const observer = new MutationObserver(update);
  observer.observe(form, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["value"],
  });

  return () => {
    form.removeEventListener("change", update);
    observer.disconnect();
  };
}

export function initSearchFilterDirtyStates(root: ParentNode = document): void {
  for (const form of root.querySelectorAll<HTMLFormElement>(
    "form.search-filters",
  )) {
    wireSearchFilterDirtyState(form);
    // Shown again from the back-forward cache, the form says what the page
    // was rendered for, not what was picked before leaving it.
    addEventListener("pageshow", (event) => {
      if (event.persisted) {
        form.reset();
      }
    });
  }
}
