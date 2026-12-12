import { describe, expect, it } from "vitest";
import { handleGuidePdfRequest, handlePdfSourceRequest } from "./pdf-proxy.ts";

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
});

describe("handleGuidePdfRequest", () => {
  const sha =
    "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c";
  const manifest = `name\tbytes\tsha256\ttext_sha256\turl\tasset\ncourses.pdf\t75968275\t${sha}\tx\thttps://guide.wisc.edu/pdf/2026-27-spring-courses.pdf\t${sha}.pdf\n`;
  const urlOf = (input: Parameters<typeof fetch>[0]) =>
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  it("streams the edition's file from its release asset, inline", async () => {
    const seen: string[] = [];
    const fakeFetch: typeof fetch = (input, init) => {
      const url = urlOf(input);
      seen.push(`${url} ${new Headers(init?.headers).get("range") ?? ""}`);
      return Promise.resolve(
        url.endsWith("files.tsv")
          ? new Response(manifest)
          : new Response(new Uint8Array([0x25]), {
              status: 206,
              headers: { "content-range": "bytes 0-0/75968275" },
            }),
      );
    };
    const response = await handleGuidePdfRequest(
      "2026-27-spring",
      "courses.pdf",
      new Request(
        "https://madgrades.com/sources/catalog/2026-27-spring/courses.pdf",
        {
          headers: { range: "bytes=0-0" },
        },
      ),
      fakeFetch,
    );
    expect(response.status).toBe(206);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="2026-27-spring-courses.pdf"',
    );
    expect(seen).toEqual([
      "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/catalog/2026-27-spring/files.tsv ",
      `https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/${sha}.pdf bytes=0-0`,
    ]);
  });

  it.each([
    ["a path in the edition", "../grades", "courses.pdf"],
    ["a file that isn't a PDF name", "2026-27-spring", "files.tsv"],
  ])("rejects %s with 404", async (_, edition, file) => {
    const response = await handleGuidePdfRequest(
      edition,
      file,
      new Request("https://madgrades.com/sources/catalog/x/y.pdf"),
      () => Promise.reject(new Error("no fetch")),
    );
    expect(response.status).toBe(404);
  });

  it("is not found for a file the edition doesn't list", async () => {
    const response = await handleGuidePdfRequest(
      "2026-27-spring",
      "undergrad.pdf",
      new Request(
        "https://madgrades.com/sources/catalog/2026-27-spring/undergrad.pdf",
      ),
      () => Promise.resolve(new Response(manifest)),
    );
    expect(response.status).toBe(404);
  });
});
