// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { expandForPrint, printExpand } from "./print-expand.ts";

const page = `
  <details data-print-expand id="sources"><summary>Sources</summary>
    <div id="math">math</div>
  </details>
  <details data-print-expand id="citations" open><summary>Reports</summary></details>
  <details class="menu" id="menu"><summary>Menu</summary></details>
  <input type="checkbox" data-print-expand id="more" />
  <input type="checkbox" id="other" />
`;

const details = (id: string) =>
  document.getElementById(id) as HTMLDetailsElement;
const checkbox = (id: string) =>
  document.getElementById(id) as HTMLInputElement;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("expandForPrint", () => {
  it("opens data disclosures and checks their expanders, leaving menus alone, then restores each as it was", () => {
    document.body.innerHTML = page;
    const restore = expandForPrint(document);
    expect(details("sources").open).toBe(true);
    expect(details("citations").open).toBe(true);
    expect(details("menu").open).toBe(false);
    expect(checkbox("more").checked).toBe(true);
    expect(checkbox("other").checked).toBe(false);

    restore();
    expect(details("sources").open).toBe(false);
    expect(details("citations").open).toBe(true);
    expect(checkbox("more").checked).toBe(false);
  });
});

describe("printExpand", () => {
  it("expands on beforeprint and restores on afterprint", () => {
    document.body.innerHTML = page;
    printExpand(window);
    window.dispatchEvent(new Event("beforeprint"));
    expect(details("sources").open).toBe(true);
    expect(checkbox("more").checked).toBe(true);
    window.dispatchEvent(new Event("afterprint"));
    expect(details("sources").open).toBe(false);
    expect(checkbox("more").checked).toBe(false);
  });

  it("restores the state from before the first beforeprint when it fires twice", () => {
    document.body.innerHTML = page;
    printExpand(window);
    window.dispatchEvent(new Event("beforeprint"));
    window.dispatchEvent(new Event("beforeprint"));
    window.dispatchEvent(new Event("afterprint"));
    expect(details("sources").open).toBe(false);
  });
});

describe("print stylesheet", () => {
  it("hides toggles and chevrons marked data-print-hide when printing", () => {
    const css = readFileSync(
      `${process.cwd()}/src/theme/global.css`,
      "utf8",
    );
    const print = css.slice(css.indexOf("@media print"));
    const hidden = /([^{}]*)\{\s*display: none !important;/.exec(print)?.[1];
    expect(hidden).toContain("[data-print-hide]");
  });
});
