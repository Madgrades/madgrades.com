import { prefetch } from "astro:prefetch";

/**
 * Starts loading a link when a finger lands on it. Astro's hover strategy
 * covers mouse and keyboard, but touch screens never hover, and touchstart
 * comes about 100 ms before the click. Links marked
 * `data-astro-prefetch="false"` are left alone, as Astro does.
 */
export function prefetchOnTouch(): void {
  document.addEventListener(
    "touchstart",
    (event) => {
      const anchor =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (anchor !== null && anchor.dataset.astroPrefetch !== "false") {
        prefetch(anchor.href, { ignoreSlowConnection: true });
      }
    },
    { passive: true },
  );
}
