export const enrollmentHistoryMessages = {
  show: /*i18n*/ {
    id: "enrollmentHistory.show",
    message: "Show students enrolled each term",
    comment:
      "Toggle on a course or subject page that opens a chart of how many students enrolled in the course, or the subject's courses, each semester",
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
  summaryOne: /*i18n*/ {
    id: "enrollmentHistory.summaryOne",
    message: "Chart of students enrolled in {term}",
    comment:
      "Screen reader label of the enrollment chart when it has one semester, such as 'Chart of students enrolled in Spring 2024'",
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
      "This counts every student in the course's sections. The grade charts above count only A to F grades, so their student numbers are often lower.",
    comment:
      "Help bubble beside the enrollment chart's definition: why its numbers differ from the student counts in the grade charts above it",
  },
  subjectNotOffered: /*i18n*/ {
    id: "enrollmentHistory.subjectNotOffered",
    message: "No courses offered",
    comment:
      "In a subject's enrollment chart tip and table for a semester none of the subject's courses was offered",
  },
  subjectDefinition: /*i18n*/ {
    id: "enrollmentHistory.subjectDefinition",
    message:
      "Students enrolled in the subject's courses, from the Registrar's Departmental Instructional Report.",
    comment:
      "One line under a subject's enrollment chart saying what it counts",
  },
  subjectDefinitionHelp: /*i18n*/ {
    id: "enrollmentHistory.subjectDefinitionHelp",
    message:
      "This counts every student in the sections of the subject's courses. A course listed under more than one subject counts once here, with all of its students. The grade charts above count only A to F grades, so their student numbers are often lower.",
    comment:
      "Help bubble beside a subject's enrollment chart definition: how cross-listed courses count, and why its numbers differ from the grade charts above it",
  },
  subjectCountsStart: /*i18n*/ {
    id: "enrollmentHistory.subjectCountsStart",
    message:
      "Instructional Reports first count this subject's students in {first}; GPA by term above starts in {gpaFirst}.",
    comment:
      "Under a subject's enrollment chart when it starts later than the GPA by term chart above because the Registrar's reports have no student count for the earlier semesters, such as 'Instructional Reports first count this subject's students in Fall 2012; GPA by term above starts in Fall 2010.'",
  },
  reportsStart: /*i18n*/ {
    id: "enrollmentHistory.reportsStart",
    message:
      "Instructional Reports start in {reportsFirst}; GPA by term above starts in {gpaFirst}.",
    comment:
      "Under the enrollment chart when it starts later than the GPA by term chart above because the Registrar's Departmental Instructional Reports only go back to Fall 2006, such as 'Instructional Reports start in Fall 2006; GPA by term above starts in Fall 1996.'",
  },
  countsStart: /*i18n*/ {
    id: "enrollmentHistory.countsStart",
    message:
      "Instructional Reports first count this course's students in {first}; GPA by term above starts in {gpaFirst}.",
    comment:
      "Under the enrollment chart when it starts later than the GPA by term chart above because the Registrar's reports have no student count for the earlier semesters, such as 'Instructional Reports first count this course's students in Fall 2012; GPA by term above starts in Fall 2010.'",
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
