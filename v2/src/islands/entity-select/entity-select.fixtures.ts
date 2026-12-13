import type { BrowserApi } from "../../api/browser/browser-api.ts";
import type { EntitySelectLabels } from "./entity-select.tsx";

export const subjectLabels: EntitySelectLabels = {
  label: "Filter subjects",
  placeholder: "Search subjects...",
  remove: "Remove {name}",
  noResults: "No results found.",
  startTyping: "Start typing to see results.",
  unavailable: "Search is unavailable right now.",
};

/** A fake API whose subject search always finds COMP SCI. */
export function fakeSubjectApi(fail = false): BrowserApi {
  const compSci = {
    code: "266",
    name: "Computer Sciences",
    abbreviation: "COMP SCI",
    graded: 1,
    averageGraded: 1,
    gpa: 3.2,
  };
  const answer = <T>(value: T) =>
    fail ? Promise.reject(new Error("offline")) : Promise.resolve(value);
  return {
    suggest: () =>
      answer({
        courses: [],
        subjects: [compSci],
        instructors: [],
        designations: [],
      }),
    searchCourses: () => answer([]),
    searchInstructors: () => answer([]),
    searchSubjects: () => answer([compSci]),
  };
}
