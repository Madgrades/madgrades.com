/**
 * The URL a directory's sort dropdown goes to: the current page's, keeping
 * its filter, with `sort` set, or left out for the default (an empty
 * value), and from the first page.
 */
export function sortedUrl(currentHref: string, sort: string): string {
  const url = new URL(currentHref);
  if (sort === "") {
    url.searchParams.delete("sort");
  } else {
    url.searchParams.set("sort", sort);
  }
  url.searchParams.delete("page");
  url.hash = "";
  return `${url.pathname}${url.search}`;
}

/**
 * Reloads the list once a sort is picked, so the dropdown needs no button;
 * without JavaScript its form's button submits it. Some browsers fire
 * `change` on each arrow key in a closed select, so a choice made with the
 * keyboard applies on Enter or when focus leaves, not on every step
 * (WCAG 3.2.2).
 */
export function watchSortSelect(root: ParentNode = document): void {
  const select = root.querySelector<HTMLSelectElement>(
    "select[data-directory-sort]",
  );
  if (select === null) {
    return;
  }
  const initial = select.value;
  let fromKeyboard = false;
  const apply = () => {
    if (select.value !== initial) {
      window.location.assign(sortedUrl(window.location.href, select.value));
    }
  };
  select.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      apply();
    } else {
      fromKeyboard = true;
    }
  });
  select.addEventListener("pointerdown", () => {
    fromKeyboard = false;
  });
  select.addEventListener("change", () => {
    if (!fromKeyboard) {
      apply();
    }
  });
  select.addEventListener("blur", apply);
}
