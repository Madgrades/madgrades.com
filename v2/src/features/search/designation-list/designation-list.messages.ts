export const designationListMessages = {
  title: /*i18n*/ {
    id: "search.designation.title",
    comment:
      "Heading of a list of courses that UW's course catalog gives a designation, such as: Courses that count for Gen Ed: Social & Behavioral Science. {designations} is one or more of them, each named as in the search.designation.name message, joined as a list.",
    message: "Courses that count for {designations}",
  },
  name: /*i18n*/ {
    id: "search.designation.name",
    comment:
      "A designation of UW's course catalog: {category} is its plain label from a course page's 'Course details' rows (such as Gen Ed, already translated), then {value}, its value quoted from the catalog in English, such as Social & Behavioral Science. Used in the list's heading and its removable filter chip.",
    message: "{category}: {value}",
  },
  source: /*i18n*/ {
    id: "search.designation.source",
    comment:
      "Source link under a list of courses with a designation, after the label 'Source:', opening the PDF of UW's course catalog that is in use now: what the link shows (the courses' designations), then the source.",
    message: "Course designations: current course catalog",
  },
  gone: /*i18n*/ {
    id: "search.designation.gone",
    comment:
      "Shown when a link names a list of courses that UW's course catalog no longer has, such as an old link to a Gen Ed list.",
    message: "This course catalog list doesn't exist anymore.",
  },
  searchAll: /*i18n*/ {
    id: "search.designation.searchAll",
    comment: "Button that opens search with every course.",
    message: "Search all courses",
  },
};
