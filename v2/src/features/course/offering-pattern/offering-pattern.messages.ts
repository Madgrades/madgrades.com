export const offeringPatternMessages = {
  title: /*i18n*/ {
    id: "course.offeringTitle",
    message: "When it's offered",
  },
  cadence: /*i18n*/ {
    id: "course.offeringCadence",
    message:
      "{cadence, select, every {Fall & Spring} fall {Fall} spring {Spring} summer {Summer} other {Offered occasionally}}",
  },
  notOfferedRecently: /*i18n*/ {
    id: "course.offeringNotRecent",
    message: "Not offered since {term}",
    comment:
      "Cadence label when a course has no offerings in the last 3 academic years.",
  },
  cadenceHelp: /*i18n*/ {
    id: "course.offeringCadenceHelp",
    message: "Based on the last 3 academic years of course schedules.",
    comment:
      "Help tooltip explaining how the course offering cadence label is computed.",
  },
  spring: /*i18n*/ { id: "course.offeringSpring", message: "Spring" },
  summer: /*i18n*/ { id: "course.offeringSummer", message: "Summer" },
  fall: /*i18n*/ { id: "course.offeringFall", message: "Fall" },
  filterTerm: /*i18n*/ {
    id: "course.offeringFilterTerm",
    message: "Filter by {term}",
  },
  clearTerm: /*i18n*/ {
    id: "course.offeringClearTerm",
    message: "Showing {term}, clear term filter",
  },
  missingTerm: /*i18n*/ {
    id: "course.offeringMissingTerm",
    message: "{term}: no data",
    comment:
      "Accessible label and tooltip for a term in the offering grid with no dataset records.",
  },
  missingLegend: /*i18n*/ {
    id: "course.offeringMissingLegend",
    message: "No data for shaded terms",
    comment:
      "Single-line legend under the offering grid explaining hatched term cells.",
  },
};
