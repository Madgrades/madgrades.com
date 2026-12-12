export const courseCuesMessages = {
  offering: /*i18n*/ {
    id: "courseCues.offering",
    comment: "How often a course has run in the last 3 years.",
    message:
      "{offering, select, every {Fall & Spring} fall {Fall} spring {Spring} summer {Summer} other {Offered occasionally}}",
  },
  notOfferedRecently: /*i18n*/ {
    id: "courseCues.notOfferedRecently",
    comment:
      "Shown in a course row when the course has not been offered in the last 3 academic years.",
    message: "Not offered since {term}",
  },
  lastTaught: /*i18n*/ {
    id: "courseCues.lastTaught",
    message: "Last taught {term}",
  },
  perYear: /*i18n*/ {
    id: "courseCues.perYear",
    comment: "About how many students get a grade in the course each year.",
    message:
      "{count, plural, one {~# student graded/yr} other {~# students graded/yr}}",
  },
  gradedInAll: /*i18n*/ {
    id: "courseCues.gradedInAll",
    comment:
      "In a course row with no grades in the last 3 years, in place of courseCues.perYear: how many A to F grades its tiny grade chart rests on, all years together.",
    message: "{count, plural, one {# grade in all} other {# grades in all}}",
  },
  termGraded: /*i18n*/ {
    id: "courseCues.termGraded",
    comment:
      "How many A to F grades the course gave in one semester, on that semester's page, such as '672 grades in Spring 2026'.",
    message:
      "{count, plural, one {# grade in {term}} other {# grades in {term}}}",
  },
  noTermGrades: /*i18n*/ {
    id: "courseCues.noTermGrades",
    comment:
      "On a semester's page, in place of courseCues.termGraded, for a course that gave no A to F grades that semester (only grades such as pass/fail or credit), such as 'No A to F grades in Spring 2020'.",
    message: "No A to F grades in {term}",
  },
  cues: /*i18n*/ { id: "courseCues.cues", message: "About this course" },
};
