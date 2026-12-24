import type { BrowserApi } from "../../api/browser/browser-api.ts";
import type { Course, CourseSuggestion } from "../../domain/course/course.ts";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import type { SearchBoxLabels } from "./search-box.tsx";

/** English labels, as the server passes them. */
export const searchBoxLabels: SearchBoxLabels = {
  label: "Search courses",
  placeholder: "Search...",
  submit: "Search",
  noResults: "No results found.",
  clear: "Clear search",
  closeSearch: "Back",
  courses: "Courses",
  otherMatches: "Other matches",
  subjects: "Subjects",
  instructors: "Instructors",
  designations: "Lists from the course catalog",
  majors: "Majors",
  designationName: "{category}: {value}",
  designationTexts: {
    genEd: "Core GenEd",
    breadth: "Breadth",
    level: "Level",
    lsCredit: "L&S credit",
    communication: "Communication",
    quantitativeReasoning: "Quantitative Reasoning",
    ethnicStudies: "Ethnic Studies",
    language: "Language",
    honors: "Honors",
    graduate: "Graduate work",
    workplace: "Workplace",
    lsCreditValue: "Counts as liberal arts and science credit",
  },
  designationLocale: "en",
  designationOneCourse: "1 course",
  designationCourses: "{count} courses",
  noResultsHint: "Try a course name or number.",
  unavailable: "Search is unavailable right now.",
  tryLabel: "Try",
  quickPicks: "Try a course",
  gradesCount: "{count} grades",
  everyTerm: "Fall & Spring",
  fallOnly: "Fall",
  springOnly: "Spring",
  summerOnly: "Summer",
  occasionally: "Occasionally",
  perYear: "~{count}/yr",
  previewChart: "Preview grade distribution",
  oneResult: "1 suggestion available",
  resultsCount: "{count} suggestions available",
  timeframeAll: "All time",
  timeframe5y: "Last 5 yrs",
  timeframe10y: "Last 10 yrs",
};

export const algorithms: Course = {
  id: "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
  code: "gxsj",
  number: "577",
  subjectCodes: ["266"],
  title: "Introduction to Algorithms",
  graded: 11070,
  averageGraded: 120.3,
  gpa: 3.09,
};

export const algorithmsWithGrades: CourseSuggestion = {
  ...algorithms,
  codes: ["COMP SCI 577"],
  lastTermLabel: "Fall 2025",
  grades: gradesFromCounts({
    A: 35,
    AB: 20,
    B: 22,
    BC: 10,
    C: 8,
    D: 3,
    F: 2,
  }),
};

/** A fake API: answers every course search with the given courses. */
export function fakeApi(
  courses: readonly CourseSuggestion[],
  fail = false,
): BrowserApi {
  const answer = <T>(value: T) =>
    fail ? Promise.reject(new Error("offline")) : Promise.resolve(value);
  return {
    suggest: () =>
      answer({ courses, subjects: [], instructors: [], designations: [] }),
    searchCourses: () => answer(courses),
    searchInstructors: () => answer([]),
    searchSubjects: () => answer([]),
  };
}

/** Subject abbreviations as the box loads them, from a data URL. */
export const compSciNames = `data:application/json,${encodeURIComponent(
  JSON.stringify({ "266": "COMP SCI" }),
)}`;

/** No abbreviations, so codes show as numbers. */
export const noSubjectNames = "data:application/json,{}";
