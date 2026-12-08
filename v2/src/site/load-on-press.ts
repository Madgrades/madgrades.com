/** A press on a link, as `pressedPage` needs it. */
export interface LinkPress {
  /** The link's resolved `href`. */
  href: string;
  /** The link's `target`, empty when it has none. */
  target: string;
  /** The link has a `download` attribute. */
  download: boolean;
  /** 0 is the primary button; a touch is always 0. */
  button: number;
  /** Ctrl, Meta, Shift or Alt was held, which opens a tab or window or saves. */
  modified: boolean;
}

/** The pages the language switch links to set a cookie and redirect. */
function isLanguageSwitch(path: string): boolean {
  return path === "/lang" || path.startsWith("/lang/");
}

/**
 * The page a press on a link will open in this tab, or undefined when the
 * press opens nothing here: another site, a download, a new tab or window,
 * the language switch, or this same page.
 */
export function pressedPage(press: LinkPress, here: URL): URL | undefined {
  if (
    press.button !== 0 ||
    press.modified ||
    press.download ||
    (press.target !== "" && press.target !== "_self")
  ) {
    return undefined;
  }
  let url: URL;
  try {
    url = new URL(press.href, here);
  } catch {
    return undefined;
  }
  url.hash = "";
  if (
    url.origin !== here.origin ||
    isLanguageSwitch(url.pathname) ||
    (url.pathname === here.pathname && url.search === here.search)
  ) {
    return undefined;
  }
  return url;
}

/**
 * Prerenders a link's page when it is pressed, so the 80 to 150 ms between
 * press and click overlaps the wait for the server, and the click shows a
 * page already rendered. A press nearly always becomes a click, so this
 * renders almost nothing the visitor does not open, unlike loading on hover
 * (docs/DECISIONS.md). Only browsers that prerender (Chromium) do it: Safari
 * never reuses a fetched page for the navigation and Firefox only once the
 * fetch has finished, so a fetch there would mostly download pages twice.
 */
export function loadOnPress(): void {
  if (
    !HTMLScriptElement.supports("speculationrules") ||
    !("prerendering" in document)
  ) {
    return;
  }
  // One rule at a time: replacing it cancels a page pressed and then let
  // go of without a click, and keeps under Chrome's limit of 10.
  let rule: HTMLScriptElement | undefined;
  let loaded = "";
  const load = (url: URL) => {
    if (url.href === loaded) {
      return;
    }
    loaded = url.href;
    const next = document.createElement("script");
    next.type = "speculationrules";
    // The prefetch rule keeps the download if Chrome declines to prerender.
    const urls = [url.href];
    next.textContent = JSON.stringify({
      prerender: [{ source: "list", urls, eagerness: "immediate" }],
      prefetch: [{ source: "list", urls, eagerness: "immediate" }],
    });
    document.head.append(next);
    rule?.remove();
    rule = next;
  };
  // Back to this page from the back-forward cache: the page left was opened
  // from the last rule, so press loads start afresh.
  addEventListener("pageshow", (event) => {
    if (event.persisted) {
      rule?.remove();
      rule = undefined;
      loaded = "";
    }
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      const page = pressedPage(
        {
          href: anchor.href,
          target: anchor.target,
          download: anchor.hasAttribute("download"),
          button: event.button,
          modified:
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey,
        },
        new URL(location.href),
      );
      if (page !== undefined) {
        load(page);
      }
    },
    { passive: true, capture: true },
  );
}
