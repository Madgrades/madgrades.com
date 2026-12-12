export const whereToStartMessages = {
  chip: /*i18n*/ {
    id: "whereToStart.heading",
    message: "Where to start",
    comment:
      "Filter chip on a subject page's course list: narrows it to courses that need no other course first and that many later courses build on",
  },
  line: /*i18n*/ {
    id: "whereToStart.lineRequisite",
    message:
      "Courses with no requisites, ranked by how many other courses list them as a requisite, directly or through another course.",
    comment: "One line under the Where to start heading on a subject page",
  },
  nextHeading: /*i18n*/ {
    id: "whereToStart.nextHeadingTakeNext",
    message: "Courses to take next",
    comment:
      "Subheading on a subject page for courses that follow the starting courses and lead to many others",
  },
  laterCourses: /*i18n*/ {
    id: "whereToStart.requisiteFor",
    message:
      "{count, plural, one {Requisite for # course} other {Requisite for # courses}} {subjects, plural, one {in # subject} other {in # subjects}}",
    comment:
      "Line on a course card: how many courses list it as a prerequisite, directly or through other courses, offered in the last 5 years",
  },
  notice: /*i18n*/ {
    id: "whereToStart.notice",
    message:
      "Madgrades reads the Guide automatically and can make mistakes. Check the official <0>Guide</0> and your <1>Degree Audit (DARS)</1>, and confirm with your <2>academic advisor</2> before you enroll.",
    comment:
      "Warning under Where to start: links to the Guide, the Degree Audit and advising",
  },
  citation: /*i18n*/ {
    id: "whereToStart.citation",
    message: "{year} Guide",
    comment: "Source link to the Guide edition the prerequisites come from",
  },
  savedCopy: /*i18n*/ {
    id: "whereToStart.savedCopy",
    message: "Archived copy (PDF)",
    comment: "Source link to Madgrades' archived copy of the Guide's PDF",
  },
};
