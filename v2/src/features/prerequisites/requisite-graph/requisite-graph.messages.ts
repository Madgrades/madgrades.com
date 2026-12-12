export const requisiteGraphMessages = {
  label: /*i18n*/ {
    id: "requisites.graphLabel",
    message:
      "{code}, its requisites and their requisites on the left, and the subjects of the courses that list it as a requisite on the right",
    comment:
      "Accessible name of the desktop graph on a course's requisites page",
  },
  columnRequisites: /*i18n*/ {
    id: "requisites.graphRequisites",
    message: "Requisites",
    comment: "Column heading in the graph",
  },
  columnTheirs: /*i18n*/ {
    id: "requisites.graphOfThese",
    message: "Requisites of these",
    comment: "Column heading in the graph: the requisites of the requisites",
  },
  columnRequiredFor: /*i18n*/ {
    id: "requisites.graphRequiredFor",
    message: "Required for",
    comment:
      "Column heading in the graph: subjects of the courses that list this course as a requisite",
  },
  subjectDetail: /*i18n*/ {
    id: "requisites.graphSubjectCount",
    message: "{count, plural, one {# course} other {# courses}}",
  },
  more: /*i18n*/ {
    id: "requisites.graphMoreCount",
    message: "{count, plural, other {# more}}",
    comment: "Under a column of the graph cut at its first boxes",
  },
};
