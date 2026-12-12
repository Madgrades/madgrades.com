export const enrollmentHistoryMessages = {
  show: /*i18n*/ {
    id: "enrollmentHistory.show",
    message: "Show students enrolled each term",
    comment:
      "Toggle on a course page that opens a chart of how many students enrolled in the course each semester",
  },
  hide: /*i18n*/ {
    id: "enrollmentHistory.hide",
    message: "Hide students enrolled each term",
    comment: "The same toggle once the enrollment chart is open; closes it",
  },
  title: /*i18n*/ {
    id: "enrollmentHistory.title",
    message: "Students enrolled each term",
    comment: "Heading of the chart of how many students enrolled each semester",
  },
  span: /*i18n*/ {
    id: "enrollmentHistory.span",
    message: "Fall and spring, {first} to {last}",
    comment:
      "Under the enrollment chart's heading: it shows fall and spring semesters only, between two terms such as Fall 2006 and Fall 2026",
  },
  axis: /*i18n*/ {
    id: "enrollmentHistory.axis",
    message: "Students enrolled",
    comment: "The enrollment chart's vertical axis title",
  },
  students: /*i18n*/ {
    id: "enrollmentHistory.students",
    message:
      "{count, plural, one {# student enrolled} other {# students enrolled}}",
    comment:
      "In the enrollment chart's tip for one semester: how many students enrolled",
  },
  noCount: /*i18n*/ {
    id: "enrollmentHistory.noCountInReport",
    message: "No count in the report",
    comment:
      "In the enrollment chart's tip and table for a semester the course was offered but the Registrar's report lists no enrollment count",
  },
  notOffered: /*i18n*/ {
    id: "enrollmentHistory.notOffered",
    message: "Not offered",
    comment:
      "In the enrollment chart's tip and table for a semester the course wasn't offered",
  },
  termSoFar: /*i18n*/ {
    id: "enrollmentHistory.termSoFar",
    message: "{term}, so far",
    comment:
      "A semester still in progress, such as 'Fall 2026, so far', in the enrollment chart's tip and table: its count may still change",
  },
  soFarKey: /*i18n*/ {
    id: "enrollmentHistory.soFarKey",
    message: "{term} is in progress, so its count may change.",
    comment:
      "Key under the enrollment chart beside a lighter bar swatch, such as 'Fall 2026 is in progress, so its count may change.'",
  },
  definition: /*i18n*/ {
    id: "enrollmentHistory.definition",
    message:
      "Students enrolled in the course's sections, from the Registrar's Departmental Instructional Report.",
    comment: "One line under the enrollment chart saying what it counts",
  },
  definitionHelp: /*i18n*/ {
    id: "enrollmentHistory.definitionHelp",
    message:
      "This counts students in sections, so it differs from the grade chart's students, which count A to F grades given, and from the enrollment rank, which uses each year's 10th-day count.",
    comment:
      "Help bubble beside the enrollment chart's definition: why its numbers differ from the grade chart's student counts and the course's enrollment rank tag",
  },
  gpaRange: /*i18n*/ {
    id: "enrollmentHistory.gpaRange",
    message: "GPA by term above covers {first} to {last}.",
    comment:
      "Under the enrollment chart when its terms differ from the GPA by term chart above it, such as 'GPA by term above covers Fall 2017 to Spring 2026.'",
  },
  term: /*i18n*/ {
    id: "enrollmentHistory.term",
    message: "Term",
    comment: "Column heading in the enrollment table: the semester",
  },
  summary: /*i18n*/ {
    id: "enrollmentHistory.summary",
    message:
      "Chart of students enrolled each fall and spring, {first} to {last}",
    comment: "Screen reader label of the enrollment chart",
  },
  source: /*i18n*/ {
    id: "enrollmentHistory.sourceColumn",
    message: "Source",
    comment:
      "Column heading in the enrollment table: links to the semester's Registrar report the count comes from",
  },
  termCiteAria: /*i18n*/ {
    id: "enrollmentHistory.termCiteAria",
    message: "View {term}'s sources",
    comment:
      "Screen reader label of the mark after a semester's enrollment count in the table; it jumps to that semester's report in the chart's sources",
  },
  csvSource: /*i18n*/ {
    id: "enrollmentHistory.csvSource",
    message:
      "UW-Madison Office of the Registrar Departmental Instructional Reports",
    comment:
      "Where the counts in the enrollment chart's downloaded CSV come from. Keep 'UW-Madison' untranslated.",
  },
};
