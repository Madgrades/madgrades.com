import {
  addOutboundLinks,
  anchorHrefs,
  isExcludedHost,
  isMadgradesHost,
  outboundUrl,
} from "./outbound-links.ts";

const page = new URL("https://beta.madgrades.com/courses/dfpf/intro");

describe("anchorHrefs", () => {
  it("reads double, single and unquoted hrefs and decodes entities", () => {
    expect(
      anchorHrefs(
        `<a class="x" href="https://a.example/?q=1&amp;r=2">A</a>
         <A HREF='/about'>B</A>
         <a data-x="1" href=https://b.example/x>C</a>
         <a href="https://c.example/&#x41;&#66;">D</a>`,
      ),
    ).toEqual([
      "https://a.example/?q=1&r=2",
      "/about",
      "https://b.example/x",
      "https://c.example/AB",
    ]);
  });

  it("leaves a reference past the last code point as written", () => {
    expect(anchorHrefs(`<a href="/x&#99999999;y">x</a>`)).toEqual([
      "/x&#99999999;y",
    ]);
  });

  it("skips anchors without an href and other tags' hrefs", () => {
    expect(
      anchorHrefs(
        `<a name="top">x</a><link href="https://fonts.example/x.css"><abbr href="nope">`,
      ),
    ).toEqual([]);
  });

  it("is not fooled by a > inside a quoted attribute", () => {
    expect(
      anchorHrefs(`<a title="1 > 0" href="https://a.example/">x</a>`),
    ).toEqual(["https://a.example/"]);
  });
});

describe("isMadgradesHost", () => {
  it("counts madgrades.com, its subdomains and the checked site", () => {
    expect(isMadgradesHost("madgrades.com", "localhost")).toBe(true);
    expect(isMadgradesHost("api.madgrades.com", "localhost")).toBe(true);
    expect(isMadgradesHost("localhost", "localhost")).toBe(true);
    expect(isMadgradesHost("notmadgrades.com", "localhost")).toBe(false);
    expect(isMadgradesHost("madgrades.com.example", "localhost")).toBe(false);
  });
});

describe("isExcludedHost", () => {
  it("excludes guide.wisc.edu, trailing dot or not, and nothing else", () => {
    expect(isExcludedHost("guide.wisc.edu")).toBe(true);
    expect(isExcludedHost("guide.wisc.edu.")).toBe(true);
    expect(isExcludedHost("registrar.wisc.edu")).toBe(false);
  });
});

describe("outboundUrl", () => {
  it("keeps other hosts' links without the fragment", () => {
    expect(outboundUrl("https://github.com/x/y#L3", page)).toBe(
      "https://github.com/x/y",
    );
    expect(outboundUrl("http://registrar.wisc.edu/dars/", page)).toBe(
      "http://registrar.wisc.edu/dars/",
    );
  });

  it("drops Madgrades' own links, relative or absolute", () => {
    expect(outboundUrl("/sources/pdf/1264.pdf#page=2", page)).toBeUndefined();
    expect(outboundUrl("#content", page)).toBeUndefined();
    expect(
      outboundUrl("https://madgrades.com/?variant=classic", page),
    ).toBeUndefined();
    expect(outboundUrl("https://api.madgrades.com", page)).toBeUndefined();
  });

  it("never requests guide.wisc.edu", () => {
    expect(
      outboundUrl("https://guide.wisc.edu/pdf/undergrad.pdf#page=1166", page),
    ).toBeUndefined();
    expect(
      outboundUrl("HTTPS://GUIDE.WISC.EDU/courses/", page),
    ).toBeUndefined();
  });

  it("skips mailto:, tel:, javascript: and unparseable hrefs", () => {
    expect(outboundUrl("mailto:hi@example.com", page)).toBeUndefined();
    expect(outboundUrl("tel:+16085551234", page)).toBeUndefined();
    expect(outboundUrl("javascript:void(0)", page)).toBeUndefined();
    expect(outboundUrl("https://exa mple.com:99999/", page)).toBeUndefined();
  });
});

describe("addOutboundLinks", () => {
  it("keeps each URL once, fragments ignored, with the first page it was on", () => {
    const other = new URL("https://beta.madgrades.com/majors/zoology-bs");
    const first = addOutboundLinks(
      new Map(),
      page,
      `<a href="https://a.example/x#one">1</a><a href="https://a.example/x#two">2</a>
       <a href="https://guide.wisc.edu/x">3</a><a href="mailto:x@y.z">4</a>`,
    );
    const both = addOutboundLinks(
      first,
      other,
      `<a href="https://a.example/x">1</a><a href="https://b.example/">2</a>`,
    );
    expect([...both.values()]).toEqual([
      { url: "https://a.example/x", page: page.href },
      { url: "https://b.example/", page: other.href },
    ]);
    expect(first.size).toBe(1);
  });
});
