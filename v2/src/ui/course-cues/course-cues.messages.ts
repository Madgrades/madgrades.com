export const courseCuesMessages = {
  level: /*i18n*/ {
    id: "courseCues.level",
    comment: "A course's level from its number, such as 500-level for 577.",
    message: "{level}-level",
  },
  offering: /*i18n*/ {
    id: "courseCues.offering",
    comment: "How often a course has run in the last 3 years.",
    message:
      "{offering, select, every {Fall & Spring} fall {Fall} spring {Spring} summer {Summer} other {Occasionally}}",
  },
  lastTaught: /*i18n*/ {
    id: "courseCues.lastTaught",
    message: "Last taught {term}",
  },
  perYear: /*i18n*/ {
    id: "courseCues.perYear",
    comment: "About how many students get a grade in the course each year.",
    message: "{count, plural, one {~# student/yr} other {~# students/yr}}",
  },
  cues: /*i18n*/ { id: "courseCues.cues", message: "About this course" },
};
