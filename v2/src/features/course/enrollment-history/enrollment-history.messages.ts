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
    message: "Students",
    comment: "The enrollment chart's vertical axis title",
  },
  students: /*i18n*/ {
    id: "enrollmentHistory.students",
    message: "{count, plural, one {# student} other {# students}}",
    comment:
      "In the enrollment chart's tip for one semester: how many students enrolled",
  },
  noCount: /*i18n*/ {
    id: "enrollmentHistory.noCount",
    message: "Not offered or no count",
    comment:
      "In the enrollment chart's tip for a semester with no enrollment count: the course wasn't offered or the report has no count",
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
