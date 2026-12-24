/**
 * Instant client-side filter for the directories filtered in the page
 * (/subjects, /majors). Matching runs on the already-rendered rows with zero
 * network requests, with the same matcher as the server render, and keeps
 * `?q=...` in sync via `history.replaceState`.
 */
import {
  markSegments,
  matchRows,
  prepareRows,
  type MatchRange,
} from "../../../domain/text-match/text-match.ts";

export interface CountTemplates {
  readonly all: string;
  readonly one: string;
  readonly other: string;
}

const shownRanges = new WeakMap<HTMLElement, string>();

/**
 * Replaces an element's text with the same text, `ranges` in `<mark>`;
 * leaves it alone when its ranges haven't changed, as most rows' don't
 * from one keystroke to the next.
 */
export function setMarks(el: HTMLElement, ranges: readonly MatchRange[]): void {
  const key = ranges.map((r) => `${String(r.start)}-${String(r.end)}`).join();
  if ((shownRanges.get(el) ?? "") === key) {
    return;
  }
  shownRanges.set(el, key);
  const text = el.textContent;
  el.replaceChildren(
    ...markSegments(text, ranges).map((segment) => {
      if (!segment.marked) {
        return document.createTextNode(segment.text);
      }
      const mark = document.createElement("mark");
      mark.textContent = segment.text;
      return mark;
    }),
  );
}

/** Next URL with `?q=...` updated and stale letter hashes cleared. */
export function directoryFilterUrl(currentHref: string, query: string): string {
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

/** Wires instant filtering on a local directory; returns a cleanup function. */
export function watchDirectoryFilter(root: ParentNode = document): () => void {
  const form = root.querySelector<HTMLFormElement>("form[data-local-filter]");
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
  if (form === null || input === null || input === undefined) {
    return () => undefined;
  }

  const clear = form.querySelector<HTMLElement>("[data-local-clear]");
  const countEl = root.querySelector<HTMLElement>("[data-local-count]");
  const emptyEl = root.querySelector<HTMLElement>("[data-local-empty]");
  const lettersNav = root.querySelector<HTMLElement>("[data-local-letters]");
  const groups = [...root.querySelectorAll<HTMLElement>("[data-local-group]")];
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

  const rows = groups.map((group) =>
    [...group.querySelectorAll<HTMLElement>("[data-local-item]")].map(
      (item) => ({
        item,
        code: item.querySelector<HTMLElement>("[data-row-code]"),
        name: item.querySelector<HTMLElement>("[data-row-name]"),
        note: item.querySelector<HTMLElement>("[data-row-note]"),
      }),
    ),
  );
  // Words split once; the server may have marked rows for ?q=.
  const prepared = prepareRows(
    rows
      .flat()
      .map(({ item, code, name, note }) => [
        code?.textContent ?? "",
        name?.textContent ?? "",
        note?.textContent ?? "",
        item.dataset.matchExtra ?? "",
      ]),
    rows
      .flat()
      .map(({ item }) => item.dataset.matchNicknames?.split("\n") ?? []),
  );
  const ignored = form.dataset.filterIgnored?.split(" ") ?? [];
  for (const { code, name, note } of rows.flat()) {
    for (const el of [code, name, note]) {
      if (el?.querySelector("mark")) {
        shownRanges.set(el, "server");
      }
    }
  }

  const apply = (value: string, syncUrl: boolean): void => {
    const trimmed = value.trim();
    const matches = matchRows(prepared, value, { ignored });
    let totalVisible = 0;
    let rowIndex = 0;

    groups.forEach((group, groupIndex) => {
      const groupRows = rows[groupIndex] ?? [];
      const groupMatches = matches.slice(rowIndex, rowIndex + groupRows.length);
      rowIndex += groupRows.length;
      let groupVisible = 0;
      groupRows.forEach(({ item, code, name, note }, index) => {
        const match = groupMatches[index];
        item.hidden = match === undefined;
        if (match !== undefined) {
          groupVisible += 1;
        }
        if (code !== null) {
          setMarks(code, match?.ranges[0] ?? []);
        }
        if (name !== null) {
          setMarks(name, match?.ranges[1] ?? []);
        }
        if (note !== null) {
          setMarks(note, match?.ranges[2] ?? []);
        }
      });
      group.hidden = groupVisible === 0;
      const letter = group.dataset.letter;
      if (letter !== undefined) {
        const link = letterLinks.get(letter);
        if (link !== undefined) {
          link.hidden = groupVisible === 0;
        }
      }
      totalVisible += groupVisible;
    });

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
      const nextUrl = directoryFilterUrl(window.location.href, value);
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
