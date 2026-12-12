import { describe, expect, it } from "vitest";
import { handleGuidePdfRequest } from "./guide-pdf-proxy.ts";

const courses2026 =
  "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c";

describe("handleGuidePdfRequest", () => {
  it("serves only the archive's listed Guide assets", async () => {
    let fetched = false;
    const fakeFetch: typeof fetch = () => {
      fetched = true;
      return Promise.resolve(new Response("", { status: 200 }));
    };
    for (const asset of [
      "0".repeat(64),
      "../../etc/passwd",
      `${courses2026}.pdf`,
      undefined,
    ]) {
      const response = await handleGuidePdfRequest(
        asset,
        new Request("https://madgrades.com/sources/guide/x.pdf"),
        fakeFetch,
      );
      expect(response.status).toBe(404);
    }
    expect(fetched).toBe(false);
  });

  it("streams a listed asset inline as a PDF from its release, forwarding Range", async () => {
    let seenUrl = "";
    let seenRange: string | null = null;
    const fakeFetch: typeof fetch = (input, init) => {
      seenUrl =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      seenRange = new Headers(init?.headers).get("range");
      return Promise.resolve(
        new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
          status: 206,
          headers: {
            "content-type": "application/octet-stream",
            "content-range": "bytes 0-3/75968275",
            "accept-ranges": "bytes",
          },
        }),
      );
    };

    const response = await handleGuidePdfRequest(
      courses2026,
      new Request(`https://madgrades.com/sources/guide/${courses2026}.pdf`, {
        headers: { range: "bytes=0-3" },
      }),
      fakeFetch,
    );

    expect(seenUrl).toBe(
      `https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/${courses2026}.pdf`,
    );
    expect(seenRange).toBe("bytes=0-3");
    expect(response.status).toBe(206);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="2026-27-spring-courses.pdf"',
    );
    expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(response.headers.get("content-range")).toBe("bytes 0-3/75968275");
  });
});
