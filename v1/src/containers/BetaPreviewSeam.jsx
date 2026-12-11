import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { betaInviteTracker } from "../utils/betaInviteEvents";
import { choseNew, newInviteHref } from "../utils/rolloutChoice";
import "../styles/containers/BetaPreviewSeam.scss";

const STORAGE_KEY = "madgrades.betaSeam.dismissed.v1";

// One tracker per page load, so the view counts once across route changes.
const tracker = betaInviteTracker(() => window.gtag);

// A visitor who already chose the new variant has no use for the invite.
function readDismissed() {
  if (choseNew(document.cookie)) {
    return true;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const BetaPreviewSeam = () => {
  const [dismissed, setDismissed] = useState(readDismissed);
  const location = useLocation();
  const pagePath = location.pathname + location.search + location.hash;

  // Counting a view is a side effect of the seam being on screen.
  useEffect(() => {
    if (!dismissed) {
      tracker.view(pagePath);
    }
  }, [dismissed, pagePath]);

  const dismiss = () => {
    tracker.dismiss(pagePath);
    try {
      window.localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // Storage may be blocked; dismiss for this session only.
    }
    setDismissed(true);
  };

  if (dismissed) {
    return null;
  }

  const newHref = newInviteHref(
    location.pathname,
    location.search,
    location.hash,
  );

  return (
    <aside
      className="BetaPreviewSeam"
      aria-label="The new Madgrades"
      data-beta-preview-seam
    >
      <div className="beta-seam-surface">
        <div className="beta-seam-inner">
          <div className="beta-seam-copy">
            <span className="beta-seam-pill">New</span>
            <span className="beta-seam-headline">
              There&apos;s a new Madgrades.
            </span>
            <a
              className="beta-seam-cta"
              href={newHref}
              onClick={() => tracker.click(pagePath)}
            >
              <span>Try the new Madgrades</span>
              <svg
                className="beta-seam-arrow"
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
          <button
            type="button"
            className="beta-seam-dismiss"
            onClick={dismiss}
            aria-label="Dismiss the new Madgrades invite"
          >
            ×
          </button>
        </div>
      </div>
      <svg
        className="beta-seam-edge"
        viewBox="0 0 1200 12"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="beta-seam-edge-fill"
          d="M0 0 H1200 V5 L1176 9 L1148 4 L1119 10 L1090 5 L1062 8 L1033 3 L1005 9 L976 4 L948 10 L919 5 L891 8 L862 4 L833 9 L805 5 L776 10 L748 4 L719 8 L691 3 L662 9 L633 5 L605 10 L576 4 L548 9 L519 4 L491 10 L462 5 L433 8 L405 3 L376 9 L348 5 L319 10 L291 4 L262 9 L233 4 L205 10 L176 5 L148 8 L119 4 L91 9 L62 5 L33 10 L12 5 L0 8 Z"
        />
        <path
          className="beta-seam-edge-line"
          d="M0 8 L12 5 L33 10 L62 5 L91 9 L119 4 L148 8 L176 5 L205 10 L233 4 L262 9 L291 4 L319 10 L348 5 L376 9 L405 3 L433 8 L462 5 L491 10 L519 4 L548 9 L576 4 L605 10 L633 5 L662 9 L691 3 L719 8 L748 4 L776 10 L805 5 L833 9 L862 4 L891 8 L919 5 L948 10 L976 4 L1005 9 L1033 3 L1062 8 L1090 5 L1119 10 L1148 4 L1176 9 L1200 5"
          fill="none"
        />
      </svg>
    </aside>
  );
};

export default BetaPreviewSeam;
