import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import DirectoryChrome from "./directory-chrome.astro";

describe("DirectoryChrome", () => {
  it("renders heading, subtitle, search form, and anchor letter links for subjects", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DirectoryChrome, {
      props: {
        heading: "Subjects",
        subtitle: {
          text: "212 subjects A to Z",
          dataAttr: "subjects",
          countTemplates: {
            all: "212 subjects A to Z",
            one: "1 matching subject",
            other: "0 matching subjects",
          },
        },
        search: {
          action: "/subjects",
          inputId: "subject-search",
          inputName: "q",
          value: "",
          label: "Filter subjects",
          placeholder: "Filter by subject or code",
          submitLabel: "Search",
          clearHref: "/subjects",
          clearLabel: "Clear",
          showClear: false,
          filterKey: "subjects",
        },
        letters: [
          { label: "A", href: "#letter-A", letterKey: "A" },
          { label: "C", href: "#letter-C", letterKey: "C", hidden: true },
        ],
        lettersLabel: "Jump to letter",
        lettersDataAttr: "subjects",
      },
    });

    expect(html).toMatch(/<h1[^>]*>Subjects<\/h1>/);
    expect(html).toContain("212 subjects A to Z");
    expect(html).toContain("data-subjects-count");
    expect(html).toContain('action="/subjects"');
    expect(html).toContain('id="subject-search"');
    expect(html).toContain('href="#letter-A"');
    expect(html).toContain('data-letter-link="C"');
    expect(html).not.toContain("scrollWidth");
  });

  it("renders active letter state and scroll script for instructors", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DirectoryChrome, {
      props: {
        heading: "Instructors",
        subtitle: {
          text: "12 instructors starting with M",
          dataAttr: "instructors",
        },
        search: {
          action: "/instructors",
          inputId: "instructor-search",
          inputName: "query",
          value: "",
          label: "Search instructors",
          placeholder: "Filter by instructor name",
          submitLabel: "Search",
          clearHref: "/instructors",
          clearLabel: "Clear",
          showClear: true,
          filterKey: "instructors",
        },
        letters: [
          { label: "All", href: "/instructors", isAll: true },
          { label: "M", href: "/instructors?letter=M", current: true },
        ],
        lettersLabel: "Browse instructors by letter",
      },
    });

    expect(html).toMatch(/<h1[^>]*>Instructors<\/h1>/);
    expect(html).toContain("12 instructors starting with M");
    expect(html).toContain("data-instructors-subtitle");
    expect(html).toContain("data-letter-all");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("scrollWidth");
  });
});
