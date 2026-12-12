import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import SectionColumns from "./section-columns.astro";
import SectionNav from "./section-nav.astro";
import SectionTarget from "./section-target.astro";

const sections = [
  { id: "instructors", label: "Instructors" },
  { id: "requisites", label: "Requisites" },
];

describe("SectionNav", () => {
  it("is a named landmark of in-page links", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SectionNav, {
      props: { sections, place: "bar" },
    });
    expect(html).toMatch(/<nav[^>]*aria-labelledby="section-nav-bar"/);
    expect(html).toContain('id="section-nav-bar"');
    expect(html).toContain("On this page");
    expect(html).toContain('href="#instructors"');
    expect(html).toContain('href="#requisites"');
    expect(html).not.toContain("<script");
  });

  it("writes its rules only when asked, once per page", async () => {
    const container = await AstroContainer.create();
    const without = await container.renderToString(SectionNav, {
      props: { sections, place: "rail" },
    });
    const withStyle = await container.renderToString(SectionNav, {
      props: { sections, place: "bar", withStyle: true },
    });
    expect(without).not.toContain("<style");
    expect(withStyle).toContain(".section-nav-bar{position:sticky");
  });
});

describe("SectionTarget and SectionColumns", () => {
  it("add no markup when off", async () => {
    const container = await AstroContainer.create();
    const target = await container.renderToString(SectionTarget, {
      slots: { default: "<p>x</p>" },
    });
    const columns = await container.renderToString(SectionColumns, {
      props: { on: false },
      slots: { default: "<p>main</p>", rail: "<p>rail</p>" },
    });
    expect(target.trim()).toBe("<p>x</p>");
    expect(columns.replace(/\s+/g, "")).toBe("<p>main</p><p>rail</p>");
  });

  it("wrap when on", async () => {
    const container = await AstroContainer.create();
    const target = await container.renderToString(SectionTarget, {
      props: { id: "enrollment" },
      slots: { default: "<p>x</p>" },
    });
    const columns = await container.renderToString(SectionColumns, {
      props: { on: true },
      slots: { default: "<p>main</p>", rail: "<p>rail</p>" },
    });
    expect(target).toContain('id="enrollment"');
    expect(columns).toContain('class="section-columns"');
    expect(columns).toMatch(/<aside class="rail">\s*<p>rail<\/p>/);
  });
});
