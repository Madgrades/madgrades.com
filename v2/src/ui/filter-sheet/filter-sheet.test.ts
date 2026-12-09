import { experimental_AstroContainer as AstroContainer } from "astro/container";
import FilterSheet from "./filter-sheet.astro";

describe("FilterSheet", () => {
  it("is a labelled dialog around the filters, with a close button", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterSheet, {
      props: { id: "filters" },
      slots: { default: "<form>fields</form>" },
    });
    expect(html).toMatch(
      /<dialog[^>]*id="filters"[^>]*aria-labelledby="filters-title"/,
    );
    expect(html).toContain('id="filters-title"');
    expect(html).toContain('aria-label="Close filters"');
    expect(html).toContain("<form>fields</form>");
    expect(html).not.toContain("sheet-foot");
  });
});
