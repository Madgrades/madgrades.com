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

interface PageState {
  readonly scrolled?: number;
  readonly prerendering?: boolean;
}

/** Shows a page with the slot in view, before its load event. */
function openPage({ scrolled = 0, prerendering = false }: PageState = {}) {
  document.head.innerHTML = "";
  document.body.innerHTML = `<main><a href="#course"><span>Course</span></a>
    <div data-ad-slot-box data-ad-placement="inline">
    <ins data-ad-client="ca-pub-test"></ins></div></main>`;
  runInPage(
    `delete window.adsbygoogle;
     window.scrollY = ${String(scrolled)};
     Object.defineProperty(document, "prerendering", {
       configurable: true, value: ${String(prerendering)},
     });
     window.IntersectionObserver = class {
       constructor(onChange) { this.onChange = onChange; }
       observe() { this.onChange([{ isIntersecting: true }]); }
       disconnect() {}
     };`,
    document.body,
  );
  const slot = document.querySelector("[data-ad-slot-box]");
  runInPage(inlineScript, slot ?? document.body);
}

const load = () => window.dispatchEvent(new Event("load"));
const scroll = () => window.dispatchEvent(new Event("scroll"));
const tap = (selector: string) =>
  document
    .querySelector(selector)
    ?.dispatchEvent(new Event("pointerdown", { bubbles: true }));

/** How many ads the page has asked AdSense for, once its promises settle. */
async function adRequests(): Promise<number> {
  await new Promise((resolve) => {
    setTimeout(resolve);
  });
  document.body.dataset.requests = "";
  runInPage(
    "document.body.dataset.requests = (window.adsbygoogle ?? []).length;",
    document.body,
  );
  return Number(document.body.dataset.requests);
}

describe("AdSlot's ad request", () => {
  it("waits for the first scroll, then is made once", async () => {
    openPage();
    load();
    expect(await adRequests()).toBe(0);
    scroll();
    scroll();
    tap("main");
    expect(await adRequests()).toBe(1);
  });

  it("is made on a tap on the page, not on a link that leaves it", async () => {
    openPage();
    load();
    tap("a span");
    expect(await adRequests()).toBe(0);
    tap("main");
    expect(await adRequests()).toBe(1);
  });

  it("waits for load when the input comes first", async () => {
    openPage();
    scroll();
    expect(await adRequests()).toBe(0);
    load();
    expect(await adRequests()).toBe(1);
  });

  it("is made at load on a page restored part way down", async () => {
    openPage({ scrolled: 600 });
    load();
    expect(await adRequests()).toBe(1);
  });

  it("is not made while the page is prerendered", async () => {
    openPage({ prerendering: true });
    load();
    scroll();
    expect(await adRequests()).toBe(0);
    document.dispatchEvent(new Event("prerenderingchange"));
    expect(await adRequests()).toBe(1);
  });
});
