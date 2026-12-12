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
 * Reloads the list as soon as a sort is picked, so the dropdown needs no
 * button; without JavaScript its form's button submits it.
 */
export function watchSortSelect(root: ParentNode = document): void {
  const select = root.querySelector<HTMLSelectElement>(
    "select[data-directory-sort]",
  );
  select?.addEventListener("change", () => {
    window.location.assign(sortedUrl(window.location.href, select.value));
  });
}
