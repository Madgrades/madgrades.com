import {
  formatCitations,
  type CitationTarget,
} from "../../domain/share/citation.ts";
import { renderMadgradesQrSvg } from "../../domain/share/qr-code.ts";
import { buildShareUrl } from "../../domain/share/share-url.ts";
import type { Timeframe } from "../../domain/terms/timeframe.ts";
import drawerCss from "./share-drawer.css?inline";

function ensureDrawerStyles(): void {
  if (document.querySelector("style[data-share-drawer-styles]") !== null) {
    return;
  }
  const style = document.createElement("style");
  style.dataset.shareDrawerStyles = "";
  style.textContent = drawerCss;
  document.head.append(style);
}

export interface OpenShareOptions {
  readonly url?: string | undefined;
  readonly title?: string | undefined;
  readonly timeframe?: Timeframe | undefined;
  readonly citation?: CitationTarget | undefined;
  readonly trigger?: HTMLElement | null | undefined;
}

let activeTrigger: HTMLElement | null = null;
let copyResetTimer: number | undefined;
const citeResetTimers = new Map<string, number>();
let wiredDialog: HTMLDialogElement | null = null;

/** Today as the reader's calendar shows it, `YYYY-MM-DD`. */
function readerDay(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${String(now.getFullYear())}-${month}-${day}`;
}

function isCoarsePointer(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (clipboard === undefined || typeof clipboard.writeText !== "function") {
    return false;
  }
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function setCopiedState(dialog: HTMLDialogElement, copied: boolean): void {
  const copyBtn = dialog.querySelector<HTMLButtonElement>("[data-share-copy]");
  const labelEl = dialog.querySelector<HTMLElement>("[data-share-copy-label]");
  const liveEl = dialog.querySelector<HTMLElement>("[data-share-live]");
  if (copyBtn === null || labelEl === null) {
    return;
  }
  const text = copied
    ? (copyBtn.dataset.textCopied ?? "Copied")
    : (copyBtn.dataset.textCopy ?? "Copy link");
  copyBtn.dataset.copied = copied ? "true" : "false";
  labelEl.textContent = text;
  if (liveEl !== null) {
    liveEl.textContent = copied ? text : "";
  }
}

function setCiteCopiedState(
  dialog: HTMLDialogElement,
  format: "apa" | "bibtex",
  copied: boolean,
): void {
  const button = dialog.querySelector<HTMLButtonElement>(
    `[data-cite-copy="${format}"]`,
  );
  const labelEl = button?.querySelector<HTMLElement>("[data-cite-copy-label]");
  const liveEl = dialog.querySelector<HTMLElement>("[data-share-live]");
  if (button === null || labelEl === null || labelEl === undefined) {
    return;
  }
  const text = copied
    ? (button.dataset.textCopied ?? "Copied")
    : (button.dataset.textCopy ?? "Copy");
  button.dataset.copied = copied ? "true" : "false";
  labelEl.textContent = text;
  if (liveEl !== null) {
    liveEl.textContent = copied ? text : "";
  }
}

function resetCiteCopiedStates(dialog: HTMLDialogElement): void {
  for (const timer of citeResetTimers.values()) {
    window.clearTimeout(timer);
  }
  citeResetTimers.clear();
  setCiteCopiedState(dialog, "apa", false);
  setCiteCopiedState(dialog, "bibtex", false);
}

function wireDialogOnce(dialog: HTMLDialogElement): void {
  if (wiredDialog === dialog) {
    return;
  }
  wiredDialog = dialog;

  const closeBtn = dialog.querySelector<HTMLButtonElement>("[data-share-close]");
  closeBtn?.addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("share-drawer-open");
    if (copyResetTimer !== undefined) {
      window.clearTimeout(copyResetTimer);
      copyResetTimer = undefined;
    }
    setCopiedState(dialog, false);
    resetCiteCopiedStates(dialog);
    if (activeTrigger?.isConnected) {
      activeTrigger.focus();
    }
    activeTrigger = null;
  });

  const copyBtn = dialog.querySelector<HTMLButtonElement>("[data-share-copy]");
  copyBtn?.addEventListener("click", () => {
    const url = dialog.dataset.currentUrl ?? "";
    if (url === "") {
      return;
    }
    void copyToClipboard(url).then((ok) => {
      if (!ok) {
        return;
      }
      setCopiedState(dialog, true);
      if (copyResetTimer !== undefined) {
        window.clearTimeout(copyResetTimer);
      }
      copyResetTimer = window.setTimeout(() => {
        setCopiedState(dialog, false);
        copyResetTimer = undefined;
      }, 2000);
    });
  });

  const nativeBtn =
    dialog.querySelector<HTMLButtonElement>("[data-share-native]");
  nativeBtn?.addEventListener("click", () => {
    const url = dialog.dataset.currentUrl ?? "";
    const title = dialog.dataset.currentTitle ?? document.title;
    if (url === "" || typeof navigator.share !== "function") {
      return;
    }
    void navigator.share({ title, url }).catch(() => {
      // User dismissed the system share sheet; keep the drawer open.
    });
  });

  for (const format of ["apa", "bibtex"] as const) {
    const button = dialog.querySelector<HTMLButtonElement>(
      `[data-cite-copy="${format}"]`,
    );
    button?.addEventListener("click", () => {
      const citationText =
        format === "apa"
          ? (dialog.dataset.citeApa ?? "")
          : (dialog.dataset.citeBibtex ?? "");
      if (citationText === "") {
        return;
      }
      void copyToClipboard(citationText).then((ok) => {
        if (!ok) {
          return;
        }
        setCiteCopiedState(dialog, format, true);
        const existing = citeResetTimers.get(format);
        if (existing !== undefined) {
          window.clearTimeout(existing);
        }
        citeResetTimers.set(
          format,
          window.setTimeout(() => {
            setCiteCopiedState(dialog, format, false);
            citeResetTimers.delete(format);
          }, 2000),
        );
      });
    });
  }
}

/**
 * Populates the shared `<dialog data-share-drawer>` with the Madgrades QR code
 * and current view URL, then opens it modally.
 */
export function openShareDrawer(options: OpenShareOptions): void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-share-drawer]");
  if (dialog === null) {
    return;
  }
  ensureDrawerStyles();
  wireDialogOnce(dialog);

  const shareUrl = buildShareUrl(
    options.url ?? window.location.href,
    options.timeframe,
  );
  const title = options.title ?? document.title;

  dialog.dataset.currentUrl = shareUrl;
  dialog.dataset.currentTitle = title;
  activeTrigger =
    options.trigger ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null);

  const subtitleEl =
    dialog.querySelector<HTMLElement>("[data-share-subtitle]");
  if (subtitleEl !== null) {
    subtitleEl.textContent = title;
    subtitleEl.hidden = title.trim() === "";
  }

  const qrSlot = dialog.querySelector<HTMLElement>("[data-share-qr]");
  if (qrSlot !== null) {
    const qrAlt = qrSlot.dataset.qrAlt ?? "";
    qrSlot.innerHTML = renderMadgradesQrSvg(shareUrl, {
      size: 200,
      label: qrAlt === "" ? undefined : qrAlt,
    });
  }

  const previewEl =
    dialog.querySelector<HTMLElement>("[data-share-url-preview]");
  if (previewEl !== null) {
    previewEl.textContent = shareUrl;
  }

  const nativeBtn =
    dialog.querySelector<HTMLButtonElement>("[data-share-native]");
  if (nativeBtn !== null) {
    nativeBtn.hidden =
      !isCoarsePointer() || typeof navigator.share !== "function";
  }

  const citeSection =
    dialog.querySelector<HTMLDetailsElement>("[data-share-cite]");
  if (citeSection !== null) {
    if (options.citation !== undefined) {
      const formatted = formatCitations({
        target: options.citation,
        url: shareUrl,
        accessedOn: readerDay(new Date()),
      });
      dialog.dataset.citeApa = formatted.apa;
      dialog.dataset.citeBibtex = formatted.bibtex;
      const apaEl = dialog.querySelector<HTMLElement>("[data-cite-apa]");
      const bibtexEl = dialog.querySelector<HTMLElement>("[data-cite-bibtex]");
      if (apaEl !== null) {
        apaEl.textContent = formatted.apa;
      }
      if (bibtexEl !== null) {
        bibtexEl.textContent = formatted.bibtex;
      }
      citeSection.hidden = false;
      citeSection.open = false;
    } else {
      delete dialog.dataset.citeApa;
      delete dialog.dataset.citeBibtex;
      citeSection.hidden = true;
      citeSection.open = false;
    }
  }

  setCopiedState(dialog, false);
  resetCiteCopiedStates(dialog);
  document.documentElement.classList.add("share-drawer-open");
  if (!dialog.open) {
    dialog.showModal();
  }
}
