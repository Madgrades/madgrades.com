// @vitest-environment jsdom
import source from "./ad-slot.astro?raw";

// Astro renders no components in jsdom, so the inline script comes from the
// component's source.
const inlineScript =
  /<script is:inline>([\s\S]*?)<\/script>/.exec(source)?.[1] ?? "";

/** Runs `code` in the page's own window, which is not Vitest's global. */
function runInPage(code: string, parent: Element) {
  const script = document.createElement("script");
  script.textContent = code;
  parent.append(script);
}

/** Loads a page with the slot in view, scrolled down by `scrolled` pixels. */
function openPage(scrolled: number) {
  document.head.innerHTML = "";
  document.body.innerHTML = `<div data-ad-slot-box data-ad-placement="inline">
    <ins data-ad-client="ca-pub-test"></ins></div>`;
  runInPage(
    `delete window.adsbygoogle;
     window.scrollY = ${String(scrolled)};
     window.IntersectionObserver = class {
       constructor(onChange) { this.onChange = onChange; }
       observe() { this.onChange([{ isIntersecting: true }]); }
       disconnect() {}
     };`,
    document.body,
  );
  const slot = document.querySelector("[data-ad-slot-box]");
  runInPage(inlineScript, slot ?? document.body);
  window.dispatchEvent(new Event("load"));
}

const adScripts = () =>
  document.querySelectorAll('script[src*="adsbygoogle"]').length;

describe("AdSlot's ad request", () => {
  it("waits for the visitor's first input, then is made once", () => {
    openPage(0);
    expect(adScripts()).toBe(0);
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("pointerdown"));
    expect(adScripts()).toBe(1);
  });

  it("is made at once on a page restored part way down", () => {
    openPage(600);
    expect(adScripts()).toBe(1);
  });
});
