/**
 * GA4 events for the beta invite seam (containers/BetaPreviewSeam.jsx), so
 * GA shows how many visitors see the invite, click through and dismiss it.
 *
 * `getGtag` returns the page's gtag function, or undefined when GA is off;
 * it is read on each event because gtag is defined by index.html.
 */
export function betaInviteTracker(getGtag) {
  let viewSent = false;
  const send = (name, params) => {
    const gtag = getGtag();
    if (gtag) {
      gtag("event", name, params);
    }
  };
  return {
    // The seam stays mounted across route changes; a view is one per load.
    view(pagePath) {
      if (viewSent) {
        return;
      }
      viewSent = true;
      send("beta_invite_view", { page_path: pagePath });
    },
    // The link loads the new variant at once, so the hit goes by sendBeacon,
    // which the browser delivers after the page unloads.
    click(pagePath) {
      send("beta_invite_click", {
        page_path: pagePath,
        transport_type: "beacon",
      });
    },
    dismiss(pagePath) {
      send("beta_invite_dismiss", { page_path: pagePath });
    },
  };
}
