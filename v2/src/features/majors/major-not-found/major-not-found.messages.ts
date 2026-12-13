// Copy on the page an unknown or old major's URL shows, for a student who
// followed a link to a major that was renamed or discontinued.
export const majorNotFoundMessages = {
  title: /*i18n*/ {
    id: "majorNotFound.title",
    message: "This major isn't in UW-Madison's current course catalog",
    comment:
      "Heading and browser tab title when a major's page doesn't exist, often because the major was renamed or discontinued",
  },
  text: /*i18n*/ {
    id: "majorNotFound.text",
    message:
      "It may have been renamed or dropped. Look for it in the list of majors, or search for its courses.",
    comment: "Line under the heading on a missing major's page",
  },
  allMajors: /*i18n*/ {
    id: "majorNotFound.allMajors",
    message: "See all majors",
    comment: "Button from a missing major's page to the list of majors",
  },
  searchLabel: /*i18n*/ {
    id: "majorNotFound.searchLabel",
    message: "Search courses and subjects",
    comment:
      "Label and placeholder of the search box on a missing major's page",
  },
  search: /*i18n*/ {
    id: "majorNotFound.search",
    message: "Search",
    comment: "Button that runs the search on a missing major's page",
  },
};
