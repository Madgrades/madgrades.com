/**
 * Debounced live filter for the `/instructors` directory. Fetches the
 * server-rendered `/instructors?query=...` HTML, aborts stale in-flight
 * requests, and replaces the directory list and pagination in place below
 * the A to Z bar without losing input focus or closing the mobile keyboard.
 */

import { fetchPageHtml } from "../../../api/browser/html-fragment.ts";

export interface InstructorsFilterOptions {
  readonly root?: ParentNode;
  readonly debounceMs?: number;
  readonly loadHtml?: (
    url: string,
    signal: AbortSignal,
  ) => Promise<string | undefined>;
}

/** Next `/instructors` URL for a typed filter query, preserving locale/theme params. */
export function instructorsFilterUrl(
  currentHref: string,
  query: string,
): string {
  const url = new URL(currentHref);
  const trimmed = query.trim();
  url.searchParams.delete("q");
  url.searchParams.delete("page");
  url.searchParams.delete("letter");
  for (const key of [...url.searchParams.keys()]) {
    if (
      key === "subjects" ||
      key === "subjects[]" ||
      /^subjects\[\d+\]$/.test(key)
    ) {
      url.searchParams.delete(key);
    }
  }
  if (trimmed === "") {
    url.searchParams.delete("query");
  } else {
    url.searchParams.set("query", trimmed);
  }
  return `${url.pathname}${url.search}`;
}

/** Wires debounced live filtering on `/instructors`; returns a cleanup function. */
export function watchInstructorsFilter(
  options: InstructorsFilterOptions = {},
): () => void {
  const root = options.root ?? document;
  const debounceMs = options.debounceMs ?? 200;
  const loadHtml = options.loadHtml ?? fetchPageHtml;

  const form = root.querySelector<HTMLFormElement>(
    "form[data-instructors-filter]",
  );
  const input = form?.querySelector<HTMLInputElement>('input[name="query"]');
  const results = root.querySelector<HTMLElement>("[data-instructors-results]");
  if (
    form === null ||
    input === null ||
    input === undefined ||
    results === null
  ) {
    return () => undefined;
  }

  const clear = form.querySelector<HTMLElement>("[data-instructors-clear]");
  const subtitleEl = root.querySelector<HTMLElement>(
    "[data-instructors-subtitle]",
  );
  const letterLinks = [
    ...root.querySelectorAll<HTMLAnchorElement>(".letters .letter-link"),
  ];
  const allLink = root.querySelector<HTMLAnchorElement>(
    ".letters [data-letter-all]",
  );

  let lastUrl = `${window.location.pathname}${window.location.search}`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let activeController: AbortController | undefined;

  const setLoading = (loading: boolean): void => {
    if (loading) {
      results.setAttribute("aria-busy", "true");
      results.setAttribute("data-loading", "true");
      form.setAttribute("data-loading", "true");
    } else {
      results.removeAttribute("aria-busy");
      results.removeAttribute("data-loading");
      form.removeAttribute("data-loading");
    }
  };

  const updateLetterState = (trimmed: string): void => {
    for (const link of letterLinks) {
      link.removeAttribute("aria-current");
    }
    if (trimmed === "" && allLink !== null) {
      allLink.setAttribute("aria-current", "page");
    }
  };

  const run = async (queryValue: string): Promise<void> => {
    const trimmed = queryValue.trim();
    const targetUrl = instructorsFilterUrl(window.location.href, queryValue);
    if (targetUrl === lastUrl) {
      activeController?.abort();
      activeController = undefined;
      setLoading(false);
      if (clear !== null) {
        clear.hidden = trimmed === "";
      }
      return;
    }

    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    setLoading(true);

    let html: string | undefined;
    try {
      html = await loadHtml(targetUrl, controller.signal);
    } finally {
      if (activeController === controller) {
        activeController = undefined;
        setLoading(false);
      }
    }
    if (controller.signal.aborted) {
      return;
    }
    if (html === undefined) {
      return;
    }

    const parsed = new DOMParser().parseFromString(html, "text/html");
    const nextResults = parsed.querySelector<HTMLElement>(
      "[data-instructors-results]",
    );
    if (nextResults === null) {
      return;
    }

    const imported = Array.from(nextResults.childNodes, (node) =>
      document.importNode(node, true),
    );
    results.replaceChildren(...imported);
    const nextSubtitle = parsed.querySelector<HTMLElement>(
      "[data-instructors-subtitle]",
    );
    if (subtitleEl !== null && nextSubtitle !== null) {
      subtitleEl.textContent = nextSubtitle.textContent;
    }
    lastUrl = targetUrl;
    updateLetterState(trimmed);
    if (clear !== null) {
      clear.hidden = trimmed === "";
    }
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.replaceState(null, "", targetUrl);
    }
  };

  const schedule = (queryValue: string): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = undefined;
      void run(queryValue);
    }, debounceMs);
  };

  const onInput = (): void => {
    if (clear !== null) {
      clear.hidden = input.value.trim() === "";
    }
    const targetUrl = instructorsFilterUrl(window.location.href, input.value);
    if (targetUrl === lastUrl) {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      activeController?.abort();
      activeController = undefined;
      setLoading(false);
      return;
    }
    setLoading(true);
    schedule(input.value);
  };

  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    void run(input.value);
  };

  const onClear = (event: MouseEvent): void => {
    event.preventDefault();
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    input.value = "";
    if (clear !== null) {
      clear.hidden = true;
    }
    void run("");
    input.focus();
  };

  input.addEventListener("input", onInput);
  form.addEventListener("submit", onSubmit);
  clear?.addEventListener("click", onClear);

  return () => {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    activeController?.abort();
    activeController = undefined;
    setLoading(false);
    input.removeEventListener("input", onInput);
    form.removeEventListener("submit", onSubmit);
    clear?.removeEventListener("click", onClear);
  };
}
