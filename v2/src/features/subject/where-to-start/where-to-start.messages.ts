export const whereToStartMessages = {
  heading: /*i18n*/ {
    id: "whereToStart.heading",
    message: "Where to start",
    comment: "Heading of a subject page section listing good first courses",
  },
  line: /*i18n*/ {
    id: "whereToStart.lineBuildOn",
    message:
      "These courses don't need another course first, and later courses build on them. The more later courses, the higher on the list.",
    comment: "One line under the Where to start heading on a subject page",
  },
  nextHeading: /*i18n*/ {
    id: "whereToStart.nextHeading",
    message: "Common next steps",
    comment:
      "Subheading on a subject page for courses that follow the starting courses and lead to many others",
  },
  laterCourses: /*i18n*/ {
    id: "whereToStart.laterCourses",
    message:
      "{count, plural, one {# later course builds on it} other {# later courses build on it}}, {subjects, plural, one {in # subject} other {in # subjects}}",
    comment:
      "Line on a course card: how many courses list it as a prerequisite, directly or through other courses, offered in the last 5 years",
  },
  empty: /*i18n*/ {
    id: "whereToStart.emptyPlain",
    message:
      "No course in this subject both needs no other course first and has several later courses that build on it.",
    comment: "Where to start section on a subject page with no courses to show",
  },
  showMore: /*i18n*/ {
    id: "whereToStart.showMore",
    message: "Show {count} more",
    comment: "Button under a Where to start list that shows its other courses",
  },
  howCounted: /*i18n*/ {
    id: "whereToStart.howCounted",
    message: "Show how this is counted",
    comment: "Fold under Where to start that explains the later course counts",
  },
  method: /*i18n*/ {
    id: "whereToStart.method",
    message:
      "A later course counts when its prerequisites in UW's course catalog name this course, or name a course whose prerequisites name it, and so on. Only courses offered in the last 5 years count, and courses only graduate or professional students can take are left out of the list.",
  },
  methodOptions: /*i18n*/ {
    id: "whereToStart.methodOptions",
    message:
      "When a prerequisite is one of several courses, each of them is counted, so a course that is one option out of six counts the same as one every student must take. A bigger count means more later courses list it, not that it's required for them.",
  },
  notice: /*i18n*/ {
    id: "whereToStart.notice",
    message:
      "Madgrades interprets UW-Madison's course catalog (the Guide) automatically and can make mistakes. Check the official <0>catalog</0> and your <1>Degree Audit (DARS)</1>, and confirm with your <2>academic advisor</2> before you enroll.",
    comment:
      "Warning under Where to start: links to the Guide, the Degree Audit and advising",
  },
  citation: /*i18n*/ {
    id: "whereToStart.citation",
    message: "UW's {year} course catalog",
    comment: "Source link to the Guide edition the prerequisites come from",
  },
  savedCopy: /*i18n*/ {
    id: "whereToStart.savedCopy",
    message: "Archived copy (PDF)",
    comment: "Source link to Madgrades' archived copy of the Guide's PDF",
  },
};
