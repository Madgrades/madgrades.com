/**
 * Instant client-side filter for the `/subjects` directory. Matching runs on
 * the already-rendered subject rows with zero network requests and keeps
 * `?q=...` in sync via `history.replaceState`.
 */

export interface SubjectSearchFields {
  readonly abbreviation: string;
  readonly name: string;
  readonly code: string;
}

export interface CountTemplates {
  readonly all: string;
  readonly one: string;
  readonly other: string;
}

/** Lowercased searchable text for one subject row. */
export function subjectSearchText(subject: SubjectSearchFields): string {
  return `${subject.abbreviation} ${subject.name} ${subject.code}`.toLowerCase();
}

/** True when every whitespace-separated word in `query` appears in `haystack`. */
export function matchesSubjectText(haystack: string, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (trimmed === "") {
    return true;
  }
  const tokens = trimmed.split(/\s+/);
  return tokens.every((token) => haystack.includes(token));
}

/** Next `/subjects` URL with `?q=...` updated and stale letter hashes cleared. */
export function subjectsFilterUrl(currentHref: string, query: string): string {
  const url = new URL(currentHref);
  const trimmed = query.trim();
  url.searchParams.delete("query");
  if (trimmed === "") {
    url.searchParams.delete("q");
  } else {
    url.searchParams.set("q", trimmed);
    url.hash = "";
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Localized subtitle count for the current filter state. */
export function formatFilteredCount(
  visible: number,
  query: string,
  templates: CountTemplates,
): string {
  if (query.trim() === "") {
    return templates.all;
  }
  if (visible === 1) {
    return templates.one;
  }
  return templates.other.replace("0", String(visible));
}

/** Wires instant filtering on `/subjects`; returns a cleanup function. */
export function watchSubjectsFilter(root: ParentNode = document): () => void {
  const form = root.querySelector<HTMLFormElement>(
    "form[data-subjects-filter]",
  );
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
  if (form === null || input === null || input === undefined) {
    return () => undefined;
  }

  const clear = form.querySelector<HTMLAnchorElement>("[data-subjects-clear]");
  const countEl = root.querySelector<HTMLElement>("[data-subjects-count]");
  const emptyEl = root.querySelector<HTMLElement>("[data-subjects-empty]");
  const lettersNav = root.querySelector<HTMLElement>("[data-subjects-letters]");
  const groups = [
    ...root.querySelectorAll<HTMLElement>("[data-subject-group]"),
  ];
  const letterLinks = new Map<string, HTMLElement>();
  for (const link of root.querySelectorAll<HTMLElement>("[data-letter-link]")) {
    const letter = link.dataset.letterLink;
    if (letter !== undefined) {
      letterLinks.set(letter, link);
    }
  }

  const templates: CountTemplates = {
    all: countEl?.dataset.countAll ?? countEl?.textContent ?? "",
    one: countEl?.dataset.countOne ?? "",
    other: countEl?.dataset.countOther ?? "",
  };

  const apply = (value: string, syncUrl: boolean): void => {
    const trimmed = value.trim();
    let totalVisible = 0;

    for (const group of groups) {
      const items = group.querySelectorAll<HTMLElement>("[data-subject-item]");
      let groupVisible = 0;
      for (const item of items) {
        const matched = matchesSubjectText(
          item.dataset.filterText ?? "",
          value,
        );
        item.hidden = !matched;
        if (matched) {
          groupVisible += 1;
        }
      }
      group.hidden = groupVisible === 0;
      const letter = group.dataset.letter;
      if (letter !== undefined) {
        const link = letterLinks.get(letter);
        if (link !== undefined) {
          link.hidden = groupVisible === 0;
        }
      }
      totalVisible += groupVisible;
    }

    if (lettersNav !== null) {
      lettersNav.hidden = totalVisible === 0;
    }
    if (emptyEl !== null) {
      emptyEl.hidden = totalVisible > 0;
    }
    if (countEl !== null) {
      countEl.textContent = formatFilteredCount(totalVisible, value, templates);
    }
    if (clear !== null) {
      clear.hidden = trimmed === "";
    }

    if (syncUrl) {
      const nextUrl = subjectsFilterUrl(window.location.href, value);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    }
  };

  const onInput = (): void => {
    apply(input.value, true);
  };
  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    apply(input.value, true);
  };
  const onClear = (event: MouseEvent): void => {
    event.preventDefault();
    input.value = "";
    apply("", true);
    input.focus();
  };
  const onPopState = (): void => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("q") ?? params.get("query") ?? "";
    input.value = next;
    apply(next, false);
  };

  input.addEventListener("input", onInput);
  form.addEventListener("submit", onSubmit);
  clear?.addEventListener("click", onClear);
  window.addEventListener("popstate", onPopState);

  return () => {
    input.removeEventListener("input", onInput);
    form.removeEventListener("submit", onSubmit);
    clear?.removeEventListener("click", onClear);
    window.removeEventListener("popstate", onPopState);
  };
}
