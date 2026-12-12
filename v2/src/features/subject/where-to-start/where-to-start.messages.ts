export const whereToStartMessages = {
  heading: /*i18n*/ {
    id: "whereToStart.heading",
    message: "Where to start",
    comment: "Heading of a subject page section listing good first courses",
  },
  line: /*i18n*/ {
    id: "whereToStart.line",
    message:
      "These courses don't need another course first, and the most other courses build on them.",
    comment: "One line under the Where to start heading on a subject page",
  },
  nextHeading: /*i18n*/ {
    id: "whereToStart.nextHeading",
    message: "Common next steps",
    comment:
      "Subheading on a subject page for courses that follow the starting courses and lead to many others",
  },
  leadsTo: /*i18n*/ {
    id: "whereToStart.leadsTo",
    message:
      "{count, plural, one {Leads to # course} other {Leads to # courses}} {subjects, plural, one {in # subject} other {in # subjects}}",
    comment:
      "Line on a course card: how many courses list it as a prerequisite, directly or through others, offered in the last 5 years",
  },
  empty: /*i18n*/ {
    id: "whereToStart.empty",
    message:
      "No course in this subject both needs nothing first and leads to {count} or more other courses.",
    comment: "Where to start section on a subject page with no courses to show",
  },
  note: /*i18n*/ {
    id: "whereToStart.note",
    message:
      "From the prerequisites in the Guide, counting courses offered in the last 5 years. Not official: check the Guide and ask your advisor.",
    comment: "Small print under the Where to start section",
  },
};
