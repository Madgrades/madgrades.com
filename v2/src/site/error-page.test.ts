import { ApiTiming } from "../api/server/api-timing.ts";
import { Code, ConnectError } from "@connectrpc/connect";
import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../i18n/i18n.ts";
import ErrorPage from "../pages/500.astro";
import { noFlags } from "./flags/flag-evaluation.ts";

// The error page, src/pages/500.astro, is tested here: a test under
// src/pages would ship in the server as a route (route-files.test.ts).
async function render(error: unknown, locale: RenderLocale = "en") {
  // The header's search box is a Preact island.
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const response = await withLocale(locale, () =>
    container.renderToResponse(ErrorPage, {
      partial: false,
      request: new Request("http://localhost:4321/courses/c1"),
      locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
      props: { error },
    }),
  );
  return { response, html: await response.text() };
}

function rateLimited(): ConnectError {
  return new ConnectError(
    "This address is over the site key's rate limit.",
    Code.ResourceExhausted,
    new Headers({ "retry-after": "7" }),
  );
}

describe("the error page", () => {
  // The middleware makes a page with Retry-After a 429 (middleware.test.ts).
  it("says to slow down, with the API's wait", async () => {
    const { response, html } = await render(rateLimited());
    expect(response.headers.get("retry-after")).toBe("7");
    expect(html).toMatch(/<h1[^>]*>Slow down<\/h1>/);
    expect(html).toContain(
      "You&#39;re loading pages too quickly. Try again in a few seconds.",
    );
    expect(html).not.toContain("site key");
  });

  it("says it in Chinese", async () => {
    const { html } = await render(rateLimited(), "zh-CN");
    expect(html).toMatch(/<h1[^>]*>请放慢速度<\/h1>/);
    expect(html).toContain("页面加载过快，请几秒后再试。");
  });

  it("keeps other errors as they were, with no Retry-After", async () => {
    for (const error of [
      new ConnectError("down", Code.Unavailable),
      new Error("boom"),
      undefined,
    ]) {
      const { response, html } = await render(error);
      expect(response.headers.get("retry-after")).toBeNull();
      expect(html).toMatch(/<h1[^>]*>Something went wrong<\/h1>/);
    }
  });
});
