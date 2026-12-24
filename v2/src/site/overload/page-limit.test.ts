// @vitest-environment node
import { once } from "node:events";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { locales, type Locale } from "../../i18n/locale.ts";
import type { BusyPage } from "./busy-pages.ts";
import { isPageRequest, limitPages } from "./page-limit.ts";

const closers: (() => void)[] = [];
afterEach(() => {
  for (const close of closers.splice(0)) {
    close();
  }
});

const busyPages = new Map(
  locales.map(({ locale }): [Locale, BusyPage] => {
    const html = Buffer.from(`busy ${locale}`);
    return [
      locale,
      {
        headers: { "cache-control": "private, no-store" },
        html,
        gzip: gzipSync(html),
      },
    ];
  }),
);

/** A limited server whose pages finish only when the test ends them. */
async function start(
  timeouts: { placeTimeoutMs?: number; waitTimeoutMs?: number } = {},
) {
  const open = new Map<string, ServerResponse>();
  const server = createServer((request, response) => {
    if (request.url === "/healthz") {
      response.end("ok");
    } else {
      open.set(request.url ?? "", response);
    }
  });
  limitPages(server, busyPages, {
    building: 1,
    waiting: 1,
    placeTimeoutMs: 60_000,
    waitTimeoutMs: 60_000,
    ...timeouts,
  });
  // What the server has seen arrive and leave, after the limit has.
  const arrived = new Set<string>();
  const left = new Set<string>();
  server.on("request", ({ url = "" }, response: ServerResponse) => {
    arrived.add(url);
    response.once("close", () => left.add(url));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  closers.push(() => {
    server.closeAllConnections();
    server.close();
  });
  const { port } = server.address() as AddressInfo;
  const get = (path: string, init: RequestInit = {}) =>
    // A test server, not the API.
    // eslint-disable-next-line no-restricted-globals
    fetch(`http://127.0.0.1:${String(port)}${path}`, init);
  const started = (path: string) =>
    vi.waitFor(() => {
      const response = open.get(path);
      if (response === undefined) {
        throw new Error(`${path} has not started`);
      }
      return response;
    });
  const seen = (paths: ReadonlySet<string>, path: string) =>
    vi.waitFor(() => {
      expect(paths).toContain(path);
    });
  return { get, open, started, arrived, left, seen };
}

describe("isPageRequest", () => {
  it.each(["/", "/courses/gxsj/algorithms?a=b.c", "/search?query=x", "/terms"])(
    "limits %s",
    (url) => {
      expect(isPageRequest("GET", url)).toBe(true);
    },
  );

  it.each([
    "/healthz",
    "/readyz",
    "/version.json",
    "/_astro/a.js",
    "/courses/gxsj/citations.json",
    "/suggest?query=x",
    "/shortlist/courses",
    "/lang?to=es",
  ])("never limits %s", (url) => {
    expect(isPageRequest("GET", url)).toBe(false);
  });

  it("never limits what an open page's script asks for", () => {
    expect(isPageRequest("GET", "/instructors?query=x", "empty")).toBe(false);
    expect(isPageRequest("GET", "/instructors?query=x", "document")).toBe(true);
  });

  it("never limits a form post", () => {
    expect(isPageRequest("POST", "/flags")).toBe(false);
  });
});

describe("limitPages", () => {
  it("builds one, makes one wait, and turns the next away", async () => {
    const site = await start();
    const first = site.get("/a");
    const building = await site.started("/a");
    const second = site.get("/b");
    await site.seen(site.arrived, "/b");
    const third = await site.get("/c");
    expect(third.status).toBe(503);
    expect(third.headers.get("retry-after")).toBe("60");
    expect(third.headers.get("cache-control")).toBe("private, no-store");
    expect(await third.text()).toBe("busy en");
    expect(site.open.has("/b")).toBe(false);

    building.end("a");
    expect(await (await first).text()).toBe("a");
    (await site.started("/b")).end("b");
    expect(await (await second).text()).toBe("b");
  });

  it("answers in the visitor's language, and health checks always", async () => {
    const site = await start();
    void site.get("/a").catch(() => undefined);
    await site.started("/a");
    void site.get("/b").catch(() => undefined);
    await site.seen(site.arrived, "/b");
    const spanish = await site.get("/c", {
      headers: { cookie: "x=1; lang=es" },
    });
    expect(await spanish.text()).toBe("busy es");
    expect(await (await site.get("/healthz")).text()).toBe("ok");
  });

  it("skips a waiting visitor who left", async () => {
    const site = await start();
    const first = site.get("/a");
    const building = await site.started("/a");
    const leaving = new AbortController();
    const left = site.get("/left", { signal: leaving.signal });
    await site.seen(site.arrived, "/left");
    leaving.abort();
    await expect(left).rejects.toThrow();
    await site.seen(site.left, "/left");
    building.end("a");
    await first;
    const next = site.get("/next");
    (await site.started("/next")).end("next");
    expect(await (await next).text()).toBe("next");
    expect(site.open.has("/left")).toBe(false);
  });

  it("frees the place of a page that takes too long", async () => {
    const site = await start({ placeTimeoutMs: 50 });
    void site.get("/slow").catch(() => undefined);
    await site.started("/slow");
    const next = site.get("/next");
    (await site.started("/next")).end("next");
    expect(await (await next).text()).toBe("next");
  });

  it("turns away a page that has waited too long", async () => {
    const site = await start({ waitTimeoutMs: 50 });
    const first = site.get("/a");
    const building = await site.started("/a");
    const waited = await site.get("/b");
    expect(waited.status).toBe(503);
    building.end("a");
    expect(await (await first).text()).toBe("a");
    expect(site.open.has("/b")).toBe(false);
  });

  it("keeps the place of an abandoned page until it is built", async () => {
    const site = await start();
    const leaving = new AbortController();
    const left = site.get("/left", { signal: leaving.signal });
    const building = await site.started("/left");
    leaving.abort();
    await expect(left).rejects.toThrow();
    await site.seen(site.left, "/left");
    const next = site.get("/next");
    await site.seen(site.arrived, "/next");
    expect(site.open.has("/next")).toBe(false);
    building.writeHead(200);
    (await site.started("/next")).end("next");
    expect(await (await next).text()).toBe("next");
  });
});
