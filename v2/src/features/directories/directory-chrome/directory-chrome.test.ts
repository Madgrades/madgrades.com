import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import DirectoryChrome from "./directory-chrome.astro";

describe("DirectoryChrome", () => {
  it("renders heading, subtitle, in-input clear, visually hidden submit, and A to Z links", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DirectoryChrome, {
      props: {
        heading: "Subjects",
        subtitle: {
          text: "212 subjects",
          dataAttr: "subjects",
          countTemplates: {
            all: "212 subjects",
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
          clearLabel: "Clear",
          showClear: false,
          filterKey: "subjects",
        },
        letters: [
          { label: "A", href: "#letter-A", letterKey: "A" },
          { label: "B", href: "#letter-B", letterKey: "B" },
        ],
        lettersLabel: "Jump to letter",
        lettersDataAttr: "subjects",
      },
    });
    expect(html).toContain(">Subjects</h1>");
    expect(html).toContain("212 subjects");
    expect(html).toContain("data-subjects-count");
    expect(html).toContain('action="/subjects"');
    expect(html).toContain("field-input search-input");
    expect(html).toContain('type="submit"');
    expect(html).toContain("visually-hidden");
    expect(html).toContain("search-clear");
    expect(html).toContain("data-subjects-clear");
    expect(html).not.toContain("button-primary");
    expect(html).toContain('href="#letter-A"');
  });

  it("renders active letter state and spinner for paginated directories", async () => {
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
          value: "marc",
          label: "Search instructors",
          placeholder: "Filter by instructor name",
          submitLabel: "Search",
          clearLabel: "Clear",
          showClear: true,
          filterKey: "instructors",
          showSpinner: true,
        },
        letters: [
          { label: "All", href: "/instructors", isAll: true },
          {
            label: "M",
            href: "/instructors?letter=M",
            current: true,
          },
        ],
        lettersLabel: "Browse instructors by letter",
      },
    });
    expect(html).toContain("12 instructors starting with M");
    expect(html).toContain("data-instructors-subtitle");
    expect(html).toContain("data-instructors-filter");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("search-spinner");
  });
});
