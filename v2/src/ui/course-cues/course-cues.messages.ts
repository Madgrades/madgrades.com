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
  cues: /*i18n*/ { id: "courseCues.cues", message: "About this course" },
};
