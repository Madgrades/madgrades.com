export const coursePageMessages = {
  description: /*i18n*/ {
    id: "course.description",
    message:
      "{codes} UW Madison course grade distribution and average GPA over time or by instructor.",
  },
  cumulative: /*i18n*/ { id: "course.cumulative", message: "Whole course" },
  chartTitle: /*i18n*/ {
    id: "course.chartTitle",
    message: "{course}: {selection}",
  },
  cardTitleScope: /*i18n*/ {
    id: "course.cardTitleScope",
    message: "{semesters}, {instructors}",
    comment:
      "The grade chart card's header: which semesters and which instructors it counts, such as 'All semesters, all instructors', 'Fall 2025, all instructors' or 'All semesters, Chelsea Andrews'. Keep it on one line on a phone.",
  },
  cardTitleScopeAll: /*i18n*/ {
    id: "course.cardTitleScopeAll",
    message: "All semesters, all instructors",
    comment:
      "The grade chart card's header with no semester or instructor picked. It sits on the first screen, so keep it on one line on a phone.",
  },
  scopeAllSemesters: /*i18n*/ {
    id: "course.scopeAllSemesters",
    message: "All semesters",
    comment:
      "First half of the grade chart's header when no semester is picked, before a comma and the instructors.",
  },
  scopeAllInstructors: /*i18n*/ {
    id: "course.scopeAllInstructors",
    message: "all instructors",
    comment:
      "Second half of the grade chart's header when no instructor is picked, after the semesters and a comma, so it starts lowercase.",
  },
  gpaTitle: /*i18n*/ {
    id: "course.gpaTitle",
    message: "Average GPA: whole course vs. {instructor}",
  },
  courseCumulative: /*i18n*/ {
    id: "course.courseCumulative",
    message: "Whole course",
    comment:
      "The whole course's line on the GPA chart, beside an instructor's.",
  },
  instructorAndTerm: /*i18n*/ {
    id: "course.instructorAndTerm",
    message: "{instructor} ({term})",
  },
  range: /*i18n*/ { id: "course.range", message: "{first} to {last}" },
  noGrades: /*i18n*/ {
    id: "course.noGrades",
    message: "No grades have been reported for this course.",
  },
  compare: /*i18n*/ {
    id: "course.compare",
    message: "Compare with another course",
  },
  comparePill: /*i18n*/ {
    id: "course.comparePill",
    message: "Compare",
  },
  instructorLabel: /*i18n*/ {
    id: "course.instructorLabel",
    message: "Instructor",
  },
  clearInstructor: /*i18n*/ {
    id: "course.clearInstructor",
    message: "Clear {name}",
  },
  clearTerm: /*i18n*/ {
    id: "course.clearTerm",
    message: "Clear {term}",
  },
  semesterAllPill: /*i18n*/ {
    id: "course.semesterAllPill",
    message: "Semester",
  },
  clearTimeframe: /*i18n*/ {
    id: "course.clearTimeframe",
    message: "Clear timeframe",
  },
  customRangeLabel: /*i18n*/ {
    id: "course.customRangeLabel",
    message: "Custom range",
  },
  allInstructors: /*i18n*/ {
    id: "course.allInstructors",
    message: "All instructors",
    comment:
      "Baseline series label when comparing a single instructor against all instructors within a scoped timeframe.",
  },
  filteredToRange: /*i18n*/ {
    id: "course.filteredToRange",
    message: "Filtered to {timeframe} ({range})",
    comment:
      "Chart card subtitle stating the active timeframe and exact term span applied to both series.",
  },
  filteredTo: /*i18n*/ {
    id: "course.filteredTo",
    message: "Filtered to {timeframe}",
    comment:
      "Chart card subtitle stating the active timeframe applied to both series.",
  },
  filteredNoGradesInstructorTerm: /*i18n*/ {
    id: "course.filteredNoGradesInstructorTerm",
    message:
      "{instructor} taught this course in {term}, but no A to F grades were reported.",
    comment:
      "Shown in place of the grade chart when the selected instructor and semester have zero A-F letter grades.",
  },
  filteredNoGradesInstructor: /*i18n*/ {
    id: "course.filteredNoGradesInstructor",
    message: "No A to F grades were reported for {instructor} in this course.",
    comment:
      "Shown in place of the grade chart when the selected instructor has zero A-F letter grades.",
  },
  filteredNoGradesTerm: /*i18n*/ {
    id: "course.filteredNoGradesTerm",
    message: "No A to F grades were reported for {term}.",
    comment:
      "Shown in place of the grade chart when the selected semester has zero A-F letter grades.",
  },
  filteredNoGradesSelection: /*i18n*/ {
    id: "course.filteredNoGradesSelection",
    message: "No A to F grades were reported for this selection.",
    comment:
      "Fallback empty-state message when a filtered course selection has zero A-F letter grades.",
  },
  clearFilters: /*i18n*/ {
    id: "course.clearFilters",
    message: "Clear filters",
  },
  viewAllTerms: /*i18n*/ {
    id: "course.viewAllTerms",
    message: "View all terms",
  },
  clearInstructorAction: /*i18n*/ {
    id: "course.clearInstructorAction",
    message: "Clear instructor",
    comment:
      "Action link in the timeframe fallback banner to clear the instructor filter and view the course in the chosen timeframe.",
  },
  cardTitleBaselineCompare: /*i18n*/ {
    id: "course.cardTitleBaselineCompare",
    message: "{baseline} vs. {selection}",
  },
  fallbackRetired: /*i18n*/ {
    id: "course.fallbackRetired",
    message: "Last taught {term}, so this shows all years.",
    comment:
      "Quiet notice when a retired course has no grades in the active timeframe and falls back to all-time.",
  },
  fallbackInstructor5y: /*i18n*/ {
    id: "course.fallbackInstructor5y",
    message:
      "{name} has no grades in the last 5 years. Showing all-time grades instead.",
    comment:
      "Callout notice when the selected instructor has no grades in the last 5 years.",
  },
  fallbackInstructor10y: /*i18n*/ {
    id: "course.fallbackInstructor10y",
    message:
      "{name} has no grades in the last 10 years. Showing all-time grades instead.",
    comment:
      "Callout notice when the selected instructor has no grades in the last 10 years.",
  },
  fallbackInstructorCustom: /*i18n*/ {
    id: "course.fallbackInstructorCustom",
    message:
      "{name} has no grades in the selected range. Showing all-time grades instead.",
    comment:
      "Callout notice when the selected instructor has no grades in a custom semester range.",
  },
  resetFilters: /*i18n*/ {
    id: "course.resetFilters",
    message: "Reset",
  },
  compareToSubject: /*i18n*/ {
    id: "course.compareToSubject",
    message: "vs. {subject} average",
    comment:
      "Quiet chart toolbar toggle to overlay the parent subject's grade distribution.",
  },
  hideSubjectBaseline: /*i18n*/ {
    id: "course.hideSubjectBaseline",
    message: "Hide {subject} average",
    comment:
      "Accessible label for the active subject baseline toggle link when clicking it turns the overlay off.",
  },
  compareToLast5Years: /*i18n*/ {
    id: "course.compareToLast5Years",
    message: "vs. Last 5 yrs",
    comment:
      "Quiet chart toolbar toggle to overlay the course's last 5 years against all time.",
  },
  hideLast5Years: /*i18n*/ {
    id: "course.hideLast5Years",
    message: "Hide last 5 years overlay",
    comment:
      "Accessible label for the active last-5-years toggle link when clicking it turns the overlay off.",
  },
  allTime: /*i18n*/ {
    id: "course.allTime",
    message: "All time",
    comment:
      "Baseline series label for the course's all-time distribution when comparing against the last 5 years.",
  },
  subjectAverage: /*i18n*/ {
    id: "course.subjectAverage",
    message: "{subject} average",
    comment:
      "Legend and chart title label for the parent subject baseline distribution.",
  },
  unknownName: /*i18n*/ { id: "course.unknownName", message: "(Unknown name)" },
};
