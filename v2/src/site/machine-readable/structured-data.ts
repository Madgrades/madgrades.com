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

/**
 * A course's prerequisites page: the course with the Guide's wording and
 * each course it names. Its trail comes from the page's breadcrumb.
 */
export function coursePrerequisitesData(course: {
  readonly coursePath: string;
  readonly code: string;
  readonly title: string;
  /** The Guide's wording, or empty. */
  readonly text: string;
  readonly named: readonly {
    readonly code: string;
    readonly title: string | undefined;
    readonly path: string | undefined;
  }[];
}): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    courseCode: course.code,
    url: canonicalUrl(course.coursePath),
    provider: university,
    coursePrerequisites: [
      ...(course.text === "" ? [] : [course.text]),
      ...course.named.map((named) => ({
        "@type": "Course",
        courseCode: named.code,
        ...(named.title === undefined ? {} : { name: named.title }),
        ...(named.path === undefined ? {} : { url: canonicalUrl(named.path) }),
      })),
    ],
  };
}

/** One step of a breadcrumb trail: what it says and where it leads. */
export interface Crumb {
  readonly label: string;
  /** A site path, such as `/subjects`. */
  readonly href: string;
}

/**
 * Where a page sits in the site: the sections above it, top first, and the
 * page itself. A page with no section above it has no trail.
 */
export interface BreadcrumbTrail {
  readonly above: readonly [Crumb, ...Crumb[]];
  readonly page: Crumb;
}

/** A page's trail as schema.org's BreadcrumbList, for search results. */
export function breadcrumbData(trail: BreadcrumbTrail): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...trail.above, trail.page].map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.label,
      item: canonicalUrl(crumb.href),
    })),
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
