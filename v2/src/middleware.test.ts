import type { APIContext } from "astro";
import { describe, expect, it } from "vitest";
import { t } from "./i18n/i18n.ts";
import { onRequest } from "./middleware.ts";
import { siteHeaderMessages } from "./ui/site-header/site-header.messages.ts";

// A request through the middleware, with a page that renders one message
// after an await, as pages do after calling the API.
async function request(
  headers: Record<string, string>,
  page: () => Response = () =>
    new Response(t(siteHeaderMessages.courses), {
      headers: { "content-type": "text/html" },
    }),
): Promise<Response> {
  const req = new Request("http://localhost:4321/search", { headers });
  const cookie = /(?:^|; )lang=([^;]*)/.exec(headers.cookie ?? "")?.[1];
  const context = {
    request: req,
    url: new URL(req.url),
    cookies: {
      get: (name: string) =>
        name === "lang" && cookie !== undefined ? { value: cookie } : undefined,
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
    expect(response.headers.get("vary")).toBe("Accept-Language, Cookie");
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

  it("keeps pages in every language out of shared caches", async () => {
    const chinese = await request({ "accept-language": "zh" });
    expect(chinese.headers.get("cache-control")).toBe("private, max-age=300");
    const english = await request({});
    expect(english.headers.get("cache-control")).toBe("private, max-age=300");
    expect(english.headers.get("vary")).toBe("Accept-Language, Cookie");
    expect(await english.text()).toBe("Courses");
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
    expect(limited.headers.get("cache-control")).toBe("no-store");
    expect(await limited.text()).toBe("<h1>Slow down</h1>");
    // Any other error stays a 500.
    const failed = await request({}, errorPage({}));
    expect(failed.status).toBe(500);
    expect(failed.headers.get("retry-after")).toBeNull();
  });
});
