export const coursePageMessages = {
  unofficial: /*i18n*/ {
    id: "course.unofficial",
    message:
      "Madgrades is unofficial and grades can be wrong. Check the <0>registrar's reports</0> before you rely on them. <1>How to get a mistake fixed</1>.",
    comment:
      "Note below a course page's charts. The second link goes to the corrections part of the terms of use.",
  },
  description: /*i18n*/ {
    id: "course.description",
    message:
      "{codes} UW Madison course grade distribution and average GPA over time or by instructor.",
  },
  chartTitle: /*i18n*/ {
    id: "course.chartTitle",
    message: "{course}: {selection}",
  },
  cardTitleScopeAll: /*i18n*/ {
    id: "course.cardTitleScopeAll",
    message: "All semesters, all instructors",
    comment:
      "No semester or instructor picked. It sits on the first screen. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleTerm: /*i18n*/ {
    id: "course.cardTitleTerm",
    message: "{term}, all instructors",
    comment:
      "A semester picked, such as 'Fall 2025, all instructors'. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleInstructor: /*i18n*/ {
    id: "course.cardTitleInstructor",
    message: "All semesters, {instructor}",
    comment:
      "An instructor picked, such as 'All semesters, Chelsea Andrews'. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleTermInstructor: /*i18n*/ {
    id: "course.cardTitleTermInstructor",
    message: "{term}, {instructor}",
    comment:
      "A semester and an instructor picked, such as 'Fall 2025, Chelsea Andrews'. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleTimeframe: /*i18n*/ {
    id: "course.cardTitleTimeframe",
    message: "{timeframe}, all instructors",
    comment:
      "A timeframe such as 'Last 5 yrs' chosen, no instructor picked. It sits on the first screen. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleCustom: /*i18n*/ {
    id: "course.cardTitleCustom",
    message: "Custom range, all instructors",
    comment:
      "A custom range of semesters chosen, no instructor picked. The subtitle gives the range. It sits on the first screen. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleCustomInstructor: /*i18n*/ {
    id: "course.cardTitleCustomInstructor",
    message: "Custom range, {instructor}",
    comment:
      "A custom range of semesters chosen and an instructor picked. The subtitle gives the range. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  cardTitleTimeframeInstructor: /*i18n*/ {
    id: "course.cardTitleTimeframeInstructor",
    message: "{timeframe}, {instructor}",
    comment:
      "A timeframe such as 'Last 5 yrs' chosen and an instructor picked. It is the grade chart card's header, saying which semesters and instructors the chart counts. Keep it on one line on a phone.",
  },
  gpaTitle: /*i18n*/ {
    id: "course.gpaTitle",
    message: "GPA by term, {instructor}",
    comment:
      "The GPA by term card's header when an instructor is picked. The chart draws the instructor's line beside all instructors', and its legend names both.",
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
    message: "Remove {name}",
  },
  clearTerm: /*i18n*/ {
    id: "course.clearTerm",
    message: "Remove {term}",
  },
  semesterAllPill: /*i18n*/ {
    id: "course.semesterAllPill",
    message: "Semester",
  },
  clearTimeframe: /*i18n*/ {
    id: "course.clearTimeframe",
    message: "Reset timeframe",
  },
  customRangeLabel: /*i18n*/ {
    id: "course.customRangeLabel",
    message: "Custom range",
  },
  allInstructors: /*i18n*/ {
    id: "course.allInstructors",
    message: "All instructors",
    comment:
      "Names the course's grades from every instructor: the grey series beside a picked instructor in the grade and GPA by term charts, the GPA by term line with no instructor picked, and the Sources heading before its range of semesters.",
  },
  seriesAllSemesters: /*i18n*/ {
    id: "course.seriesAllSemesters",
    message: "All semesters",
    comment:
      "The grade chart's grey series beside a picked semester, in its legend, tips and table headers: every semester's grades from all instructors.",
  },
  seriesEveryone: /*i18n*/ {
    id: "course.seriesEveryone",
    message: "All semesters, all instructors",
    comment:
      "The grade chart's grey series beside a picked instructor in a picked semester, in its legend, tips and table headers. Also the course comparison page's label for a course with no semester or instructor picked.",
  },
  seriesTimeframeEveryone: /*i18n*/ {
    id: "course.seriesTimeframeEveryone",
    message: "{timeframe}, all instructors",
    comment:
      "The grade chart's grey series beside a picked instructor in a picked semester, when a timeframe such as 'Last 5 yrs' is chosen.",
  },
  seriesCustomEveryone: /*i18n*/ {
    id: "course.seriesCustomEveryone",
    message: "Custom range, all instructors",
    comment:
      "The grade chart's grey series beside a picked instructor in a picked semester, when a custom range of semesters is chosen.",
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
  resetFiltersAction: /*i18n*/ {
    id: "course.resetFiltersAction",
    comment:
      "Button in the empty chart when going back to the default filters also puts the timeframe back to all time.",
    message: "Reset filters",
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
  subjectBaselineNote: /*i18n*/ {
    id: "course.subjectBaselineNote",
    message:
      "{subject} average: every A to F grade in {subject} courses, {range}, including this course's.",
    comment:
      "Muted line under a course's grade chart compared with its subject's average, saying what the average counts; {range} is a term span such as 'Fall 2006 to Spring 2026'.",
  },
  fiveYearBaselineNote: /*i18n*/ {
    id: "course.fiveYearBaselineNote",
    message:
      "{recentName}: this course's A to F grades, {recent}. {allName}: {all}.",
    comment:
      "Muted line under a course's grade chart comparing its last 5 years with all time; {recentName} and {allName} are the legend's names ('Last 5 yrs', 'All time'), {recent} and {all} term spans such as 'Fall 2021 to Spring 2026'.",
  },
  unknownName: /*i18n*/ { id: "course.unknownName", message: "(Unknown name)" },
};
