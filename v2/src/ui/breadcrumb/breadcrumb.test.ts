import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import Breadcrumb from "./breadcrumb.astro";

const trail = {
  above: [
    { label: "Courses", href: "/search" },
    { label: "COMP SCI 577", href: "/courses/gxsj/introduction-to-algorithms" },
  ],
  page: { label: "Requisites", href: "/courses/gxsj/prerequisites" },
} as const;

async function render(slot?: string): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Breadcrumb, {
    props: { trail },
    ...(slot === undefined ? {} : { slots: { default: slot } }),
  });
}

/** The BreadcrumbList the component writes beside its trail. */
function jsonLd(html: string): unknown {
  const text = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(
    html,
  )?.[1];
  return JSON.parse(text ?? "null");
}

describe("Breadcrumb", () => {
  it("is a labelled landmark whose last step is the current page", async () => {
    const html = await render();
    expect(html).toMatch(/<nav aria-label="Breadcrumb" class="breadcrumb">/);
    expect(html).toContain('<a href="/search">Courses</a>');
    expect(html).toContain(
      '<a href="/courses/gxsj/introduction-to-algorithms">COMP SCI 577</a>',
    );
    expect(html).toMatch(/<span[^>]*aria-current="page"[^>]*>\s*Requisites/);
    expect(html.match(/aria-current/g)).toHaveLength(1);
    // A separator after each step above the page, none after the page.
    expect(html.match(/class="breadcrumb-sep"/g)).toHaveLength(2);
  });

  it("writes the same trail as a BreadcrumbList", async () => {
    expect(jsonLd(await render())).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Courses",
          item: "https://madgrades.com/search",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "COMP SCI 577",
          item: "https://madgrades.com/courses/gxsj/introduction-to-algorithms",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Requisites",
          item: "https://madgrades.com/courses/gxsj/prerequisites",
        },
      ],
    });
  });

  it("puts the page's actions beside the trail", async () => {
    const html = await render('<button class="share">Share</button>');
    expect(html).toMatch(/<\/nav>\s*<button class="share">Share<\/button>/);
  });
});
