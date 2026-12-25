import { describe, expect, it } from "vitest";
import {
  courseCanonicalPath,
  coursePath,
  designationListPath,
  instructorPath,
  isCode,
  majorSlug,
  prerequisitesCanonicalPath,
  prerequisitesPath,
  subjectCodePath,
  subjectLabel,
  subjectPath,
  urlLabel,
} from "./entity-path.ts";

describe("urlLabel", () => {
  it("lowercases words and joins them with dashes", () => {
    expect(urlLabel("Introduction to Psychology")).toBe(
      "introduction-to-psychology",
    );
    expect(urlLabel("Calculus--Functns of Variables")).toBe(
      "calculus-functns-of-variables",
    );
    expect(urlLabel("MARC RENAULT")).toBe("marc-renault");
  });

  it("drops accents and spells out &", () => {
    expect(urlLabel("Español & Portugués")).toBe("espanol-and-portugues");
    expect(urlLabel("Food Science (Lab) II: 2nd Ed.")).toBe(
      "food-science-lab-ii-2nd-ed",
    );
  });

  it("cuts at a word boundary at 50 characters", () => {
    const title =
      "Introduction to Electro-optical and Microwave Remote Sensing Systems";
    const label = urlLabel(title);
    expect(label).toBe("introduction-to-electro-optical-and-microwave");
    expect(label.length).toBeLessThanOrEqual(50);
    expect(urlLabel("x".repeat(60))).toBe("x".repeat(50));
  });

  it("is empty without letters or digits", () => {
    expect(urlLabel("")).toBe("");
    expect(urlLabel("--")).toBe("");
  });
});

describe("paths", () => {
  it("label a course and an instructor, and canonicalize by code alone", () => {
    expect(
      coursePath({ code: "ngri", title: "Introduction to Psychology" }),
    ).toBe("/courses/ngri/introduction-to-psychology");
    expect(coursePath({ code: "ngri", title: "" })).toBe("/courses/ngri");
    expect(courseCanonicalPath({ code: "ngri" })).toBe("/courses/ngri");
    expect(instructorPath({ code: "vzghw", name: "MARC RENAULT" })).toBe(
      "/instructors/vzghw/marc-renault",
    );
  });

  it("puts a course's prerequisites page under its path", () => {
    expect(prerequisitesPath({ code: "kfxb", title: "Programming III" })).toBe(
      "/courses/kfxb/programming-iii/prerequisites",
    );
    expect(prerequisitesCanonicalPath({ code: "kfxb" })).toBe(
      "/courses/kfxb/prerequisites",
    );
  });

  it("builds canonical subject slugs from name, falling back to abbreviation", () => {
    expect(
      subjectPath({
        code: "232",
        name: "Accounting and Information Systems",
        abbreviation: "ACCT I S",
      }),
    ).toBe("/subjects/232/accounting-and-information-systems");
    expect(
      subjectPath({
        code: "124",
        name: "",
        abbreviation: "AG LIB",
      }),
    ).toBe("/subjects/124/ag-lib");
    expect(
      subjectPath({
        code: "124",
        name: "   ",
        abbreviation: "AG LIB",
      }),
    ).toBe("/subjects/124/ag-lib");
    expect(subjectPath({ code: "999", name: "", abbreviation: "" })).toBe(
      "/subjects/999",
    );
    expect(subjectCodePath("266")).toBe("/subjects/266");
    expect(
      subjectLabel({ name: "Español & Portugués", abbreviation: "SPANISH" }),
    ).toBe("espanol-and-portugues");
  });
});

describe("isCode", () => {
  it("is letters only", () => {
    expect(isCode("gxsj")).toBe(true);
    expect(isCode("GXSJ")).toBe(true);
    expect(isCode("psych-202")).toBe(false);
    expect(isCode("0006043085")).toBe(false);
    expect(isCode("")).toBe(false);
  });
});

describe("majorSlug", () => {
  it("writes an address's major as slugs are written", () => {
    expect(majorSlug("Computer Sciences BS")).toBe("computer-sciences-bs");
    expect(majorSlug("Computer-Sciences-BS.")).toBe("computer-sciences-bs");
    expect(majorSlug("Español")).toBe("espanol");
    expect(majorSlug("biology-bs-l-s")).toBe("biology-bs-l-s");
    expect(majorSlug("--")).toBe("");
  });
});

describe("designationListPath", () => {
  it("opens the search page filtered to the API's slug", () => {
    expect(
      designationListPath("core-gened/social-and-behavioral-science"),
    ).toBe("/search?designation=core-gened%2Fsocial-and-behavioral-science");
  });

  it("opens several tags at once, one parameter each", () => {
    expect(
      designationListPath(["comm-qr/communication-b", "breadth/humanities"]),
    ).toBe(
      "/search?designation=comm-qr%2Fcommunication-b&designation=breadth%2Fhumanities",
    );
  });

  it("keeps the search page's filters, in place of its own category's", () => {
    const keep = [
      ["designation", "ethnic-st/ethnic-studies"],
      ["designation", "comm-qr/communication-a"],
      ["level", "100"],
      ["term", "1272"],
    ] as const;
    expect(designationListPath("comm-qr/communication-b", keep)).toBe(
      "/search?level=100&term=1272&designation=ethnic-st%2Fethnic-studies&designation=comm-qr%2Fcommunication-b",
    );
  });
});
