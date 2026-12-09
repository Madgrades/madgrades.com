import { experimental_AstroContainer as AstroContainer } from "astro/container";
import AdSlot from "./ad-slot.astro";

vi.mock("astro:env/server", () => ({
  ADSENSE_CLIENT: "ca-pub-test",
  ADSENSE_SEARCH_SLOT: "1234",
}));

describe("AdSlot", () => {
  it("fills its column at a fixed height, inside the page gutter", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AdSlot, {
      props: { placement: "sidebar" },
    });
    expect(html).toContain('style="display:block;width:100%;height:250px"');
    expect(html).toContain('data-full-width-responsive="false"');
    expect(html).not.toContain("300px");
    expect(html).toContain("Advertisement");
  });

  it("marks its placement and leaves AdSense's class until it is shown", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AdSlot, {
      props: { placement: "inline" },
    });
    expect(html).toMatch(/class="ad-slot inline/);
    expect(html).not.toMatch(/<ins[^>]*class="adsbygoogle/);
  });
});
