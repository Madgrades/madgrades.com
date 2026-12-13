import type { MessageDescriptor } from "@lingui/core";

/** A project category for filtering the home page list. */
export type ProjectCategory = "courses" | "alerts" | "housing";

/** A student project promoted on the home page. */
export interface Project {
  readonly name: string;
  readonly category: ProjectCategory;
  readonly description: MessageDescriptor;
  readonly url: string;
  /** Projects added in the last three months get a "New!" badge. */
  readonly added: string;
}

export const projects: readonly Project[] = [
  {
    name: "Janus",
    category: "courses",
    description: /*i18n*/ {
      id: "project.janus",
      message:
        "Looking for new study buddies on campus? Add your classes, create study groups, track your studying, and post your study sessions.",
    },
    url: "https://janusproof.com",
    added: "2026-09-15",
  },
  {
    name: "MadEnroll",
    category: "alerts",
    description: /*i18n*/ {
      id: "project.madenroll",
      message:
        "Track UW-Madison course and section availability with email alerts for seat openings.",
    },
    url: "https://madenroll.com",
    added: "2026-04-05",
  },
  {
    name: "MadLease.net",
    category: "housing",
    description: /*i18n*/ {
      id: "project.madlease",
      message:
        "Helping the campus community find and post available sublease listings.",
    },
    url: "https://madlease.net",
    added: "2026-03-01",
  },
  {
    name: "MadSpace",
    category: "courses",
    description: /*i18n*/ {
      id: "project.madspace",
      message:
        "Course review platform for UW-Madison with searchable reviews, multi‑dimension ratings, and GPA/grade-distribution context.",
    },
    url: "https://madspace.app",
    added: "2026-02-13",
  },
  {
    name: "BadgerBase",
    category: "courses",
    description: /*i18n*/ {
      id: "project.badgerbase",
      message:
        "Aggregates Madgrades grade data, live enrollment, and RateMyProfessor ratings into a single connected dataset for advanced querying.",
    },
    url: "https://badgerbase.app",
    added: "2026-02-13",
  },
  {
    name: "UW Course Map",
    category: "courses",
    description: /*i18n*/ {
      id: "project.uwcoursemap",
      message:
        "Visualize course prerequisites with an interactive graph. Explore 10,000+ courses, view detailed course info, and check professor ratings all in one place.",
    },
    url: "https://uwcourses.com",
    added: "2025-11-24",
  },
  {
    name: "EnrollAlert",
    category: "alerts",
    description: /*i18n*/ {
      id: "project.enrollalert",
      message:
        "Get notified instantly when seats open up in your courses. Real-time updates synced with UW-Madison's Course Search & Enroll give you peace of mind and the best chance to snag that perfect class.",
    },
    url: "https://enrollalert.com",
    added: "2025-11-22",
  },
  {
    name: "MadHousing",
    category: "housing",
    description: /*i18n*/ {
      id: "project.madhousing",
      message:
        "Love your dorm or don't? Come share your opinion! Review UW-Madison dorms and help future students make informed housing decisions.",
    },
    url: "https://madhousing.com",
    added: "2023-01-01",
  },
];

/** Whether a project was added within three months of `now`, as v1 decides. */
export function isNew(added: string, now: Date): boolean {
  const threeMonthsAgo = new Date(now);
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  return new Date(added) > threeMonthsAgo;
}
