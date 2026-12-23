import { loadLazyIn } from "./lazy-html.ts";

/**
 * Footnote links (docs/DESIGN.md, Footnotes): a same-page link opens the
 * folded Sources disclosure around its target, and a dagger's footnote
 * (`data-footnote`, with `tabindex="-1"`) takes focus once the browser has
 * scrolled to it. When a term citation row is deferred (`data-lazy-html`),
 * its disclosure opens and loads the row before scrolling and focusing.
 * The browser's own history entry for the fragment is the Back step: Back
 * restores the scroll and this puts focus back on the dagger.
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
  const disclosureForHash = (hash: string): HTMLDetailsElement | null => {
    if (hash.length <= 1) {
      return null;
    }
    const id = decodeURIComponent(hash.slice(1));
    for (const details of doc.querySelectorAll(
      "details[data-citation-prefix]",
    )) {
      if (!(details instanceof HTMLDetailsElement)) {
        continue;
      }
      const prefix = details.getAttribute("data-citation-prefix");
      if (prefix !== null && prefix !== "" && id.startsWith(`${prefix}-`)) {
        return details;
      }
    }
    return null;
  };
  const openAround = (target: Element | null) => {
    const disclosure = target?.closest("details[data-sources-disclosure]");
    if (disclosure instanceof HTMLDetailsElement) {
      disclosure.open = true;
      void loadLazyIn(disclosure);
    }
  };
  const revealHash = (hash: string, focusFootnote = false) => {
    const target = targetOf(hash);
    if (target !== null) {
      openAround(target);
      return;
    }
    const disclosure = disclosureForHash(hash);
    if (disclosure === null) {
      return;
    }
    disclosure.open = true;
    void loadLazyIn(disclosure).then(() => {
      const loaded = targetOf(hash);
      if (loaded === null) {
        return;
      }
      loaded.scrollIntoView();
      if (focusFootnote && loaded.hasAttribute("data-footnote")) {
        loaded.focus({ preventScroll: true });
      }
    });
  };
  let origin:
    { readonly link: HTMLAnchorElement; readonly url: string } | undefined;

  revealHash(win.location.hash);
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
      const hash = link.getAttribute("href") ?? "";
      const target = targetOf(hash);
      if (target === null) {
        const disclosure = disclosureForHash(hash);
        if (disclosure === null) {
          return;
        }
        origin = { link, url: win.location.href };
        revealHash(hash, true);
        return;
      }
      openAround(target);
      if (!target.hasAttribute("data-footnote")) {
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
      revealHash(win.location.hash);
      if (win.location.href === origin?.url) {
        origin.link.focus({ preventScroll: true });
        origin = undefined;
      }
    },
    { signal },
  );
}
