import { describe, expect, it } from "vitest";
import { handlePdfSourceRequest } from "./pdf-proxy.ts";

describe("handlePdfSourceRequest", () => {
  it("rejects non-numeric term codes with 404", async () => {
    const response = await handlePdfSourceRequest(
      "../etc/passwd",
      new Request("https://madgrades.com/sources/pdf/bad.pdf"),
    );
    expect(response.status).toBe(404);
  });

  it("streams valid term PDFs inline with application/pdf and forwards Range", async () => {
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
            "content-range": "bytes 0-3/100",
            "content-length": "4",
            "accept-ranges": "bytes",
          },
        }),
      );
    };

    const response = await handlePdfSourceRequest(
      "1264",
      new Request("https://madgrades.com/sources/pdf/1264.pdf", {
        headers: { range: "bytes=0-3" },
      }),
      fakeFetch,
    );

    expect(seenUrl).toBe(
      "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf",
    );
    expect(seenRange).toBe("bytes=0-3");
    expect(response.status).toBe(206);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="1264-grades.pdf"',
    );
    expect(response.headers.get("content-range")).toBe("bytes 0-3/100");
    expect(response.headers.get("accept-ranges")).toBe("bytes");
  });

  it("returns 404 when upstream reports missing PDF", async () => {
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(new Response("not found", { status: 404 }));
    const response = await handlePdfSourceRequest(
      "9999",
      new Request("https://madgrades.com/sources/pdf/9999.pdf"),
      fakeFetch,
    );
    expect(response.status).toBe(404);
  });

  it("streams a term's Departmental Instructional Report from dir/", async () => {
    let seenUrl = "";
    const fakeFetch: typeof fetch = (input) => {
      seenUrl = typeof input === "string" ? input : "";
      return Promise.resolve(new Response(new Uint8Array([0x25])));
    };
    const response = await handlePdfSourceRequest(
      "1262",
      new Request("https://madgrades.com/sources/dir/1262.pdf"),
      fakeFetch,
      "dir",
    );
    expect(seenUrl).toBe(
      "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/dir/1262-dir.pdf",
    );
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="1262-dir.pdf"',
    );
  });
});
