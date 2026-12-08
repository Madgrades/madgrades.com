import { experimental_AstroContainer as AstroContainer } from "astro/container";
import Pagination from "./pagination.astro";

describe("Pagination", () => {
  it("links the first pages, an ellipsis and the last page", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Pagination, {
      props: {
        page: 1,
        pages: 47,
        href: (page: number) => `/explore?page=${String(page)}`,
      },
    });
    expect(html).toContain('href="/explore?page=2"');
    expect(html).toContain('href="/explore?page=47"');
    expect(html).toContain("…");
    expect(html).not.toContain('aria-label="Previous page"');
  });
});
