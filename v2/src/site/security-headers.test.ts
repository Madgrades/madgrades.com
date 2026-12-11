import { describe, expect, it } from "vitest";
import {
  htmlContentSecurityPolicy,
  nonHtmlContentSecurityPolicy,
  permissionsPolicy,
  securityHeadersFor,
} from "./security-headers.ts";

describe("htmlContentSecurityPolicy connect-src", () => {
  // gtag.js sends GA4 hits to these hosts. A blocked host drops the hit
  // silently, which once hid all beta traffic from Analytics.
  it.each([
    "https://analytics.google.com",
    "https://www.google.com",
    "https://stats.g.doubleclick.net",
    "https://region1.google-analytics.com",
  ])("allows GA4 collection at %s", (origin) => {
    const connectSrc = htmlContentSecurityPolicy
      .split("; ")
      .find((d) => d.startsWith("connect-src "));
    const sources = connectSrc?.split(" ").slice(1) ?? [];
    const host = new URL(origin).host;
    const allowed = sources.some(
      (s) =>
        s === origin ||
        (s.startsWith("https://*.") &&
          host.endsWith(s.slice("https://*".length))),
    );
    expect(allowed).toBe(true);
  });
});

describe("htmlContentSecurityPolicy Cloudflare Web Analytics", () => {
  // Cloudflare injects its beacon into proxied HTML at the edge; the CSP
  // must allow loading it and sending its reports.
  const directive = (name: string): string[] =>
    htmlContentSecurityPolicy
      .split("; ")
      .find((d) => d.startsWith(`${name} `))
      ?.split(" ")
      .slice(1) ?? [];

  it("allows the beacon script", () => {
    expect(directive("script-src")).toContain(
      "https://static.cloudflareinsights.com",
    );
  });

  it("allows the beacon to report", () => {
    expect(directive("connect-src")).toContain(
      "https://cloudflareinsights.com",
    );
  });
});

describe("securityHeadersFor", () => {
  it("returns the full HTML CSP and baseline headers for HTML responses", () => {
    const headers = new Headers(
      securityHeadersFor("text/html; charset=utf-8").map(
        ([k, v]): [string, string] => [k, v],
      ),
    );
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect(headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers.get("permissions-policy")).toBe(permissionsPolicy);
    expect(headers.get("content-security-policy")).toBe(
      htmlContentSecurityPolicy,
    );
    expect(htmlContentSecurityPolicy).toContain("frame-ancestors 'none'");
    expect(htmlContentSecurityPolicy).toContain("object-src 'none'");
    expect(htmlContentSecurityPolicy).toContain("blob:");
    expect(htmlContentSecurityPolicy).toContain(
      "https://www.googletagmanager.com",
    );
    expect(htmlContentSecurityPolicy).toContain(
      "https://pagead2.googlesyndication.com",
    );
  });

  it("uses frame-ancestors only on non-HTML responses so inline PDFs still render", () => {
    for (const contentType of [
      "application/pdf",
      "application/json",
      "image/png",
      null,
    ]) {
      const headers = new Headers(
        securityHeadersFor(contentType).map(([k, v]): [string, string] => [
          k,
          v,
        ]),
      );
      expect(headers.get("x-content-type-options")).toBe("nosniff");
      expect(headers.get("x-frame-options")).toBe("DENY");
      expect(headers.get("content-security-policy")).toBe(
        nonHtmlContentSecurityPolicy,
      );
      expect(headers.get("content-security-policy")).not.toContain(
        "object-src",
      );
    }
  });
});
