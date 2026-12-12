// Marks the "On this page" link for the section on screen with
// aria-current, for browsers without CSS scroll markers (:target-current);
// those that have them need no script. Chromium 140+ do; Safari and Firefox
// get this, about 0.4 KB.

/** The last section whose top has passed the bar, or the first. */
function currentIndex(tops: readonly number[], line: number): number {
  let index = 0;
  tops.forEach((top, i) => {
    if (top <= line) index = i;
  });
  return index;
}

export function watchSections(nav: HTMLElement): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
  const targets = links.map((link) =>
    document.getElementById(decodeURIComponent(link.hash.slice(1))),
  );
  let frame = 0;
  const update = () => {
    frame = 0;
    // Nothing is current until the bar is shown and held at the top.
    const stuck =
      nav.offsetParent !== null && nav.getBoundingClientRect().top <= 0;
    const line = nav.offsetHeight + 8;
    const index = currentIndex(
      targets.map((el) => el?.getBoundingClientRect().top ?? Infinity),
      line,
    );
    links.forEach((link, i) => {
      if (stuck && i === index) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    const current = links[index];
    if (stuck && current !== undefined) {
      const list = current.parentElement?.parentElement;
      if (list instanceof HTMLElement) {
        list.scrollLeft =
          current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
      }
    }
  };
  const schedule = () => {
    if (frame === 0) frame = requestAnimationFrame(update);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule, { passive: true });
  schedule();
}
