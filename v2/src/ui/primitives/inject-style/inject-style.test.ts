// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { injectStyle } from "./inject-style.ts";

afterEach(() => {
  document.head.innerHTML = "";
});

describe("injectStyle", () => {
  it("adds the stylesheet once, however often it is called", () => {
    injectStyle("search-box", ".a{color:red}");
    injectStyle("search-box", ".a{color:red}");
    const styles = document.head.querySelectorAll(
      "style[data-style-search-box]",
    );
    expect(styles).toHaveLength(1);
    expect(styles[0]?.textContent).toBe(".a{color:red}");
  });
});
