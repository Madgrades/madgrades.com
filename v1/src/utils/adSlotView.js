/**
 * GA4's `ad_slot_view`, the same event v2 sends: once per page, when half
 * the ad slot is on screen, with its placement. `getGtag` returns the
 * page's gtag function, or undefined when GA is off.
 */
export function watchAdSlotView(element, placement, getGtag, Observer) {
  if (!element || !Observer) {
    return () => {};
  }
  const seen = new Observer(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        seen.disconnect();
        const gtag = getGtag();
        if (gtag) {
          gtag("event", "ad_slot_view", { ad_placement: placement });
        }
      }
    },
    { threshold: 0.5 },
  );
  seen.observe(element);
  return () => seen.disconnect();
}
