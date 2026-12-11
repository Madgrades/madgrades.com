import {
  betaWelcomeKey,
  hasUnseen,
  readStored,
  seenEntryKey,
  shouldWelcome,
  writeStored,
} from "../../site/whats-new/whats-new-seen.ts";
import cornerCss from "./page-corner.css?inline";

/** Which content the peel shows: the latest entries, or the beta welcome. */
type PeelMode = "latest" | "welcome";

interface PeelState {
  readonly whatsNewPeel: true;
}

function isPeelState(state: unknown): state is PeelState {
  return (
    typeof state === "object" &&
    state !== null &&
    (state as Partial<PeelState>).whatsNewPeel === true
  );
}

/** A click that should follow the link as usual (new tab, download). */
function isModifiedClick(event: MouseEvent): boolean {
  return (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}

/**
 * Wires the page corner: the unseen dot, opening the peel on a click (one
 * history entry, so one Back closes it, as filter sheets do), closing it on
 * Escape, the close button or a tap outside, and the one-time beta welcome.
 */
export function watchPageCorner(): void {
  const corner =
    document.querySelector<HTMLAnchorElement>("[data-page-corner]");
  const peel = document.querySelector<HTMLDialogElement>("dialog[data-peel]");
  if (
    corner === null ||
    peel === null ||
    typeof peel.showModal !== "function"
  ) {
    return;
  }
  const style = document.createElement("style");
  style.textContent = cornerCss;
  document.head.append(style);
  corner.hidden = false;
  const latest = corner.dataset.latest ?? "";
  const dot = corner.querySelector<HTMLElement>("[data-page-corner-dot]");

  const syncDot = (): void => {
    const unseen = hasUnseen(latest, readStored(seenEntryKey));
    if (dot !== null) {
      dot.hidden = !unseen;
    }
    const label = unseen ? corner.dataset.labelUnseen : corner.dataset.label;
    if (label !== undefined) {
      corner.setAttribute("aria-label", label);
    }
  };

  // Reading the full page counts as seeing the newest entry.
  if (document.querySelector("[data-whats-new-page]") !== null) {
    writeStored(seenEntryKey, latest);
  }
  syncDot();

  const open = (mode: PeelMode): void => {
    if (peel.open) {
      return;
    }
    peel.dataset.mode = mode;
    peel.setAttribute(
      "aria-labelledby",
      mode === "welcome" ? "peel-welcome-title" : "peel-title",
    );
    // The page turns from the corner wherever the header is now, and the
    // fold travels just past the page's far corner. Read once per open.
    const top = Math.max(0, corner.getBoundingClientRect().top);
    peel.style.setProperty("--peel-top", `${String(top)}px`);
    peel.showModal();
    const height = peel.getBoundingClientRect().height;
    peel.style.setProperty(
      "--peel-reach",
      `${String(Math.ceil(height) + 80)}px`,
    );
    corner.setAttribute("aria-expanded", "true");
    writeStored(seenEntryKey, latest);
    syncDot();
    // The popup's own entry, so Back closes it (CLAUDE.md, UI rule 2), not
    // a client-side navigation: the URL stays the same.
    // eslint-disable-next-line no-restricted-syntax
    history.pushState({ whatsNewPeel: true } satisfies PeelState, "");
  };

  const requestClose = (): void => {
    if (isPeelState(history.state)) {
      history.back();
    } else {
      peel.close();
    }
  };

  corner.addEventListener("click", (event) => {
    if (isModifiedClick(event)) {
      return;
    }
    event.preventDefault();
    open("latest");
  });
  peel
    .querySelector<HTMLButtonElement>("[data-peel-close]")
    ?.addEventListener("click", requestClose);
  // Escape.
  peel.addEventListener("cancel", (event) => {
    event.preventDefault();
    requestClose();
  });
  // A tap outside the page lands on the dialog's backdrop.
  peel.addEventListener("click", (event) => {
    if (event.target === peel) {
      requestClose();
    }
  });
  peel.addEventListener("close", () => {
    corner.setAttribute("aria-expanded", "false");
    corner.focus({ preventScroll: true });
  });

  const syncWithHistory = (): void => {
    if (peel.open && !isPeelState(history.state)) {
      peel.close();
    }
  };
  // A reload on the peel's entry starts closed; drop the stale state so the
  // next open pushes one fresh entry.
  if (isPeelState(history.state)) {
    history.replaceState(null, "");
  }
  addEventListener("popstate", syncWithHistory);
  addEventListener("pageshow", () => {
    syncWithHistory();
    syncDot();
  });

  if (
    shouldWelcome(
      peel.dataset.welcome !== undefined,
      readStored(betaWelcomeKey),
    )
  ) {
    // Remembered as soon as it shows, so it never opens a second time even
    // if the visitor leaves without closing it.
    writeStored(betaWelcomeKey, "shown");
    open("welcome");
  }
}
