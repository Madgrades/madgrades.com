/**
 * Footnote links (docs/DESIGN.md, Footnotes): a same-page link opens the
 * folded Sources disclosure around its target, and a dagger's footnote
 * (`data-footnote`, with `tabindex="-1"`) takes focus once the browser has
 * scrolled to it. The browser's own history entry for the fragment is the
 * Back step: Back restores the scroll and this puts focus back on the dagger.
 */
export function footnoteLinks(
  win: Window,
  signal: AbortSignal = new AbortController().signal,
): void {
  const doc = win.document;
  const targetOf = (hash: string): HTMLElement | null =>
    hash.length > 1
      ? doc.getElementById(decodeURIComponent(hash.slice(1)))
      : null;
  const openAround = (target: Element | null) => {
    const disclosure = target?.closest("details[data-sources-disclosure]");
    if (disclosure instanceof HTMLDetailsElement) {
      disclosure.open = true;
    }
  };
  let origin:
    { readonly link: HTMLAnchorElement; readonly url: string } | undefined;

  openAround(targetOf(win.location.hash));
  doc.addEventListener(
    "click",
    (event) => {
      const link =
        event.target instanceof Element
          ? event.target.closest('a[href^="#"]')
          : null;
      if (!(link instanceof HTMLAnchorElement)) {
        return;
      }
      const target = targetOf(link.getAttribute("href") ?? "");
      openAround(target);
      if (target?.hasAttribute("data-footnote") !== true) {
        return;
      }
      origin = { link, url: win.location.href };
      // Focus after the default action has moved to the fragment, without a
      // second scroll.
      win.setTimeout(() => {
        target.focus({ preventScroll: true });
      }, 0);
    },
    { signal },
  );
  win.addEventListener(
    "hashchange",
    () => {
      openAround(targetOf(win.location.hash));
      if (win.location.href === origin?.url) {
        origin.link.focus({ preventScroll: true });
        origin = undefined;
      }
    },
    { signal },
  );
}
