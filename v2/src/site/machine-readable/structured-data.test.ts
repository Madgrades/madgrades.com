import { describe, expect, it } from "vitest";
import {
  courseData,
  datasetData,
  instructorData,
  jsonLdText,
  webSiteData,
  type StructuredData,
} from "./structured-data.ts";

/**
 * The properties each type must have (Google's structured data rules for
 * Course, the schema.org definitions for the rest), and the ones it may.
 */
const shapes: Record<string, { required: string[]; allowed: string[] }> = {
  WebSite: { required: ["name", "url"], allowed: ["potentialAction"] },
  Course: {
    required: ["name", "description", "provider"],
    allowed: ["courseCode", "url"],
  },
  Person: { required: ["name"], allowed: ["url", "worksFor"] },
  Dataset: {
    required: ["name", "description"],
    allowed: [
      "url",
      "isAccessibleForFree",
      "isBasedOn",
      "temporalCoverage",
      "creator",
    ],
  },
};

/** Checks a JSON-LD object against its type's shape, after a round trip. */
function expectValid(data: StructuredData, type: string) {
  const parsed = JSON.parse(jsonLdText(data)) as Record<string, unknown>;
  expect(parsed["@context"]).toBe("https://schema.org");
  expect(parsed["@type"]).toBe(type);
  const shape = shapes[type];
  if (shape === undefined) {
    throw new Error(`no shape for ${type}`);
  }
  for (const key of shape.required) {
    expect(parsed[key], key).toBeTruthy();
  }
  const keys = Object.keys(parsed).filter((k) => !k.startsWith("@"));
  expect(
    keys.filter((k) => ![...shape.required, ...shape.allowed].includes(k)),
  ).toEqual([]);
  for (const value of Object.values(parsed)) {
    if (typeof value === "string" && value.startsWith("http")) {
      expect(() => new URL(value)).not.toThrow();
    }
  }
  return parsed;
}

/** The university, by name and nothing else: no link, no claim of being it. */
const universityByName = {
  "@type": "CollegeOrUniversity",
  name: "University of Wisconsin-Madison",
};

describe("structured data", () => {
  it("describes the site and its search", () => {
    expectValid(webSiteData, "WebSite");
  });

  it("describes a course, offered by the university", () => {
    const parsed = expectValid(
      courseData({
        path: "/courses/abc",
        codes: ["COMP SCI 577", "MATH 577"],
        title: "Introduction to Algorithms",
      }),
      "Course",
    );
    expect(parsed).toMatchObject({
      name: "Introduction to Algorithms",
      courseCode: "COMP SCI 577",
      url: "https://madgrades.com/courses/abc",
      provider: universityByName,
    });
    expect(parsed.provider).toEqual(universityByName);
    expect(parsed.description).toContain("COMP SCI 577, MATH 577");
  });

  it("describes an instructor, working for the university", () => {
    const parsed = expectValid(
      instructorData({ path: "/instructors/7", name: "MARC RENAULT" }),
      "Person",
    );
    expect(parsed).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "MARC RENAULT",
      url: "https://madgrades.com/instructors/7",
      worksFor: universityByName,
    });
  });

  it("describes the data set as unofficial and names its source", () => {
    const parsed = expectValid(datasetData, "Dataset");
    expect(parsed.description).toContain("not affiliated");
    expect(parsed.isBasedOn).toBe("https://registrar.wisc.edu/grade-reports/");
    expect(JSON.stringify(parsed)).not.toMatch(
      /"(sourceOrganization|publisher|funder)"/,
    );
  });

  it("can't be broken out of its script element by a name", () => {
    const text = jsonLdText(
      instructorData({ path: "/instructors/1", name: "</script><b>" }),
    );
    expect(text).not.toContain("<");
    expect((JSON.parse(text) as { name: string }).name).toBe("</script><b>");
  });
});
