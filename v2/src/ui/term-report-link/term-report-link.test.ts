// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { iconShapes } from "../primitives/icon/icon-shapes.ts";
import { termReportLinkMarkup } from "./term-report-link.ts";

describe("termReportLinkMarkup", () => {
  it("names the link and draws its flag in CSS, with no <svg> in it", () => {
    document.body.innerHTML = termReportLinkMarkup({
      className: "citation-report-btn",
      row: { termLabel: "Spring 2026", gpa: "3.31" },
      label: "Report a data issue for Spring 2026",
      title: "Report a data issue",
    }).html;
    const link = document.querySelector("a[data-term-report]");
    expect(link?.getAttribute("aria-label")).toBe(
      "Report a data issue for Spring 2026",
    );
    expect(link?.children).toHaveLength(0);
    expect(link?.querySelector("svg")).toBeNull();
  });

  it("masks the flag with the flag icon's shapes", () => {
    const css = readFileSync(
      path.join(import.meta.dirname, "term-report-flag.css"),
      "utf8",
    );
    const dataUrl = /url\("data:image\/svg\+xml,([^"]+)"\)/.exec(css)?.[1];
    const svg = decodeURIComponent(dataUrl ?? "");
    expect(svg).toContain("viewBox='0 0 24 24'");
    expect(svg).toContain(iconShapes.flag.replaceAll('"', "'"));
  });
});
