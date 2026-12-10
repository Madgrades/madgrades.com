const storageKey = "mg_timeframe_scroll";
const maxAgeMs = 15_000;

interface SavedScroll {
  readonly path: string;
  readonly y: number;
  readonly at: number;
}

function restoreScroll(): void {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw === null) {
      return;
    }
    sessionStorage.removeItem(storageKey);
    const parsed = JSON.parse(raw) as Partial<SavedScroll>;
    if (
      typeof parsed.path !== "string" ||
      typeof parsed.y !== "number" ||
      typeof parsed.at !== "number"
    ) {
      return;
    }
    if (
      parsed.path === window.location.pathname &&
      Date.now() - parsed.at < maxAgeMs &&
      parsed.y > 0
    ) {
      window.scrollTo({ top: parsed.y, behavior: "instant" });
    }
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
}

/**
 * Preserves the viewport scroll position across full-page `/timeframe` cookie
 * switches so clicking a timeframe pill in the footer keeps the page in place.
 */
export function initTimeframeScroll(): void {
  const doc = document as Document & { readonly prerendering?: boolean };
  if (doc.prerendering === true) {
    document.addEventListener("prerenderingchange", restoreScroll, {
      once: true,
    });
  } else {
    restoreScroll();
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const link = target.closest<HTMLAnchorElement>("a[data-timeframe-choice]");
    if (link === null) {
      return;
    }
    try {
      const payload: SavedScroll = {
        path: window.location.pathname,
        y: window.scrollY,
        at: Date.now(),
      };
      sessionStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore when storage is blocked.
    }
  });
}
