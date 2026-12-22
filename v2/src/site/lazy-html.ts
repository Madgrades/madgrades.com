/**
 * Loads deferred HTML fragments (`data-lazy-html="<url>"`) on demand when a
 * visitor opens a collapsed `<details>`, expands a "Show all" checkbox, or
 * prints the page. Each endpoint answers with JSON `{ html }` so responses
 * stay out of HTML page-view counters and search indexes.
 */
const inFlight = new WeakMap<Element, Promise<void>>();

/**
 * Fetches and appends the lazy HTML for one container, deduplicating
 * concurrent calls. Leaves `data-lazy-html` intact if the request fails so a
 * later toggle can retry.
 */
export function loadLazyContainer(container: Element): Promise<void> {
  const url = container.getAttribute("data-lazy-html");
  if (url === null || url === "") {
    return Promise.resolve();
  }
  const existing = inFlight.get(container);
  if (existing !== undefined) {
    return existing;
  }
  container.setAttribute("aria-busy", "true");
  const request = (async () => {
    try {
      const response = await fetch(url, {
        headers: { accept: "application/json" },
      });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { html?: unknown };
      if (typeof payload.html !== "string") {
        return;
      }
      container.insertAdjacentHTML("beforeend", payload.html);
      container.removeAttribute("data-lazy-html");
      container.setAttribute("data-lazy-loaded", "");
    } catch {
      // Network error or offline: keep data-lazy-html so a later toggle retries.
    } finally {
      container.removeAttribute("aria-busy");
      inFlight.delete(container);
    }
  })();
  inFlight.set(container, request);
  return request;
}

/** Loads every pending `[data-lazy-html]` container inside (or equal to) `root`. */
export async function loadLazyIn(root: ParentNode): Promise<void> {
  const containers: Element[] = [];
  if (root instanceof Element && root.hasAttribute("data-lazy-html")) {
    containers.push(root);
  }
  for (const el of root.querySelectorAll("[data-lazy-html]")) {
    containers.push(el);
  }
  if (containers.length === 0) {
    return;
  }
  await Promise.all(containers.map(loadLazyContainer));
}

/**
 * Watches collapsed disclosures, "Show all" checkboxes, and `beforeprint` so
 * deferred fragments load as soon as a visitor reveals them.
 */
export function watchLazyHtml(
  win: Window,
  signal: AbortSignal = new AbortController().signal,
): void {
  const doc = win.document;

  for (const details of doc.querySelectorAll("details")) {
    if (details.querySelector("[data-lazy-html]") === null) {
      continue;
    }
    if (details.open) {
      void loadLazyIn(details);
    }
    details.addEventListener(
      "toggle",
      () => {
        if (details.open) {
          void loadLazyIn(details);
        }
      },
      { signal },
    );
  }

  for (const input of doc.querySelectorAll<HTMLInputElement>(
    "input.show-all-input:checked",
  )) {
    if (input.parentElement !== null) {
      void loadLazyIn(input.parentElement);
    }
  }

  doc.addEventListener(
    "change",
    (event) => {
      const target = event.target;
      if (
        !(target instanceof HTMLInputElement) ||
        !target.classList.contains("show-all-input") ||
        !target.checked ||
        target.parentElement === null
      ) {
        return;
      }
      void loadLazyIn(target.parentElement);
    },
    { signal },
  );

  win.addEventListener(
    "beforeprint",
    () => {
      void loadLazyIn(doc);
    },
    { signal },
  );
}
