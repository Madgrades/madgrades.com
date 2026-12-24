import type { APIContext } from "astro";
import { describe, expect, it, vi } from "vitest";
import { recordPageView } from "./api/server/site-api.ts";
import { t } from "./i18n/i18n.ts";
import { onRequest } from "./middleware.ts";
import { siteHeaderMessages } from "./ui/site-header/site-header.messages.ts";

vi.mock("./api/server/site-api.ts", () => ({ recordPageView: vi.fn() }));
// The `mg_labs` cookie turns on one flag for this visitor, whatever the
// registry holds.
vi.mock("./site/flags/flag-settings.ts", () => ({
  flagsForRequest: (request: Request) => ({
    on: new Set(),
    optedIn: request.headers.get("cookie")?.includes("mg_labs=") ? ["x"] : [],
    owner: undefined,
  }),
}));

// A request through the middleware, with a page that renders one message
// after an await, as pages do after calling the API.
async function request(
  headers: Record<string, string>,
  page: () => Response = () =>
    new Response(t(siteHeaderMessages.courses), {
      headers: { "content-type": "text/html" },
    }),
  setCookies: string[] = [],
): Promise<Response> {
  const req = new Request("http://localhost:4321/search", { headers });
  const cookie = /(?:^|; )lang=([^;]*)/.exec(headers.cookie ?? "")?.[1];
  const context = {
    request: req,
    url: new URL(req.url),
    cookies: {
      get: (name: string) =>
        name === "lang" && cookie !== undefined ? { value: cookie } : undefined,
      headers: () => setCookies.values(),
    },
    locals: {},
  } as unknown as APIContext;
  const response = await onRequest(context, async () => {
    await new Promise((resolve) => setTimeout(resolve, 1));
    return page();
  });
  if (!(response instanceof Response)) {
    throw new Error("the middleware returned no response");
  }
  return response;
}

describe("onRequest", () => {
  it("renders in the browser's language", async () => {
    const response = await request({ "accept-language": "zh-CN,zh;q=0.9" });
    expect(await response.text()).toBe("课程");
    expect(response.headers.get("vary")).toBe(
      "Accept, Accept-Language, Cookie",
    );
  });

  it("lets the saved choice override the browser", async () => {
    const english = await request({
      "accept-language": "zh-CN",
      cookie: "lang=en",
    });
    expect(await english.text()).toBe("Courses");
    const chinese = await request({
      "accept-language": "en-US",
      cookie: "theme=dark; lang=zh-CN",
    });
    expect(await chinese.text()).toBe("课程");
  });

  it("lets the edge share English pages only", async () => {
    const english = await request({ "accept-language": "en-US,en;q=0.9" });
    expect(english.headers.get("cache-control")).toBe(
      "public, max-age=0, s-maxage=3600, stale-while-revalidate=3600",
    );
    expect(english.headers.get("vary")).toBe("Accept, Accept-Language, Cookie");
    expect(await english.text()).toBe("Courses");
    for (const headers of [
      { "accept-language": "zh" },
      { "accept-language": "fr, zh;q=0.5" },
      { cookie: "lang=zh-CN" },
    ]) {
      const chinese = await request(headers);
      expect(await chinese.text()).toBe("课程");
      expect(chinese.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("never lets a shared cache keep a response that sets a cookie", async () => {
    const fromRoute = await request(
      {},
      () =>
        new Response("<p>hi</p>", {
          headers: {
            "content-type": "text/html",
            "cache-control": "public, max-age=60",
            "set-cookie": "a=b",
          },
        }),
    );
    expect(fromRoute.headers.get("cache-control")).toBe("private, no-store");
    const fromAstro = await request({}, undefined, ["theme=clean; Path=/"]);
    expect(fromAstro.headers.get("cache-control")).toBe("private, no-store");
  });

  it("says how long the render and its API calls took", async () => {
    const response = await request({ "accept-language": "en" });
    expect(response.headers.get("server-timing")).toMatch(
      /^render;dur=\d+\.\d, api;dur=0\.0;desc="0 calls", api-cache;desc=none$/,
    );
  });

  it("counts a page for the warm-up unless only this visitor can see it", async () => {
    vi.mocked(recordPageView).mockClear();
    const own = await request({ cookie: "mg_labs=x" });
    expect(own.headers.get("x-robots-tag")).toBe("noindex");
    expect(recordPageView).not.toHaveBeenCalled();
    await request({});
    expect(recordPageView).toHaveBeenCalledOnce();
  });

  it("never stores a missing page", async () => {
    const missing = await request(
      {},
      () =>
        new Response("<h1>Not found</h1>", {
          status: 404,
          headers: { "content-type": "text/html" },
        }),
    );
    expect(missing.headers.get("cache-control")).toBe("private, no-store");
  });

  it("answers the rate-limited error page as a 429", async () => {
    const errorPage = (headers: Record<string, string>) => () =>
      new Response("<h1>Slow down</h1>", {
        status: 500,
        headers: { "content-type": "text/html", ...headers },
      });
    const limited = await request({}, errorPage({ "retry-after": "7" }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("7");
    expect(limited.headers.get("cache-control")).toBe("private, no-store");
    expect(await limited.text()).toBe("<h1>Slow down</h1>");
    // Any other error stays a 500.
    const failed = await request({}, errorPage({}));
    expect(failed.status).toBe(500);
    expect(failed.headers.get("retry-after")).toBeNull();
    expect(failed.headers.get("cache-control")).toBe("private, no-store");
  });

  it("sets baseline security headers on HTML and non-HTML responses", async () => {
    const html = await request({ "accept-language": "en" });
    expect(html.headers.get("x-content-type-options")).toBe("nosniff");
    expect(html.headers.get("x-frame-options")).toBe("DENY");
    expect(html.headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(html.headers.get("permissions-policy")).toContain("camera=()");
    expect(html.headers.get("content-security-policy")).toContain(
      "default-src 'self'",
    );
    expect(html.headers.get("content-security-policy")).toContain(
      "frame-ancestors 'none'",
    );

    const pdf = await request(
      {},
      () =>
        new Response("pdf", {
          headers: {
            "content-type": "application/pdf",
            "content-disposition": 'inline; filename="1262-grades.pdf"',
          },
        }),
    );
    expect(pdf.headers.get("x-content-type-options")).toBe("nosniff");
    expect(pdf.headers.get("x-frame-options")).toBe("DENY");
    expect(pdf.headers.get("content-security-policy")).toBe(
      "frame-ancestors 'none'",
    );
  });
});
