import { canonicalOrigin, canonicalUrl } from "./canonical-url.ts";
import { gradeReportsUrl } from "./llms-txt.ts";

/** A schema.org JSON-LD object, as it goes in a page's head. */
export type StructuredData = Readonly<Record<string, unknown>>;

/**
 * The university, by name only. It is the courses' provider and the
 * instructors' employer; nothing here says Madgrades is part of it.
 */
const university = {
  "@type": "CollegeOrUniversity",
  name: "University of Wisconsin-Madison",
} as const;

/** The site's search box, on every page (as v1 had it). */
export const webSiteData: StructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Madgrades",
  url: canonicalOrigin,
  potentialAction: {
    "@type": "SearchAction",
    target: `${canonicalOrigin}/search?query={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

/** A course page: the course as UW-Madison offers it. */
export function courseData(course: {
  readonly path: string;
  /** Its codes, such as ["COMP SCI 577", "MATH 577"]; the first is its code. */
  readonly codes: readonly string[];
  readonly title: string;
}): StructuredData {
  const [code = ""] = course.codes;
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    courseCode: code,
    description: `Grade distribution and average GPA of ${course.codes.join(", ")} (${course.title}) at UW-Madison, from the registrar's grade reports.`,
    url: canonicalUrl(course.path),
    provider: university,
  };
}

/** An instructor page: the person and where they taught. */
export function instructorData(instructor: {
  readonly path: string;
  readonly name: string;
}): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: instructor.name,
    url: canonicalUrl(instructor.path),
    worksFor: university,
  };
}

/** The about page: the data set Madgrades publishes, and its source. */
export const datasetData: StructuredData = {
  "@context": "https://schema.org",
  "@type": "Dataset",
  name: "Madgrades: UW-Madison grade distributions",
  description:
    "Grade distributions and average GPAs for University of Wisconsin-Madison courses, instructors and subjects since Fall 1996, parsed from the Office of the Registrar's public grade reports. Independent and unofficial: not affiliated with or endorsed by UW-Madison.",
  url: canonicalUrl("/about"),
  isAccessibleForFree: true,
  isBasedOn: gradeReportsUrl,
  temporalCoverage: "1996/..",
  creator: { "@type": "Organization", name: "Madgrades", url: canonicalOrigin },
};

/**
 * The text of a `<script type="application/ld+json">`. `<` is escaped so a
 * name can never close the script element.
 */
export function jsonLdText(data: StructuredData): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
