export const designationListMessages = {
  title: /*i18n*/ {
    id: "search.designation.title",
    comment:
      "Heading of a list of courses that UW's course catalog gives a designation, such as: Courses tagged Core GenEd: Social & Behavioral Science. {designations} is one or more of them, each named as in the search.designation.name message, joined as a list.",
    message: "Courses tagged {designations}",
  },
  titleAnyOf: /*i18n*/ {
    id: "search.designation.titleAnyOf",
    comment:
      "Heading of a list of courses when many of UW's course catalog tags of one kind are picked, too many to name; removable filter chips under it name them. Each course has at least one of them, not all.",
    message: "Courses with any of these catalog tags",
  },
  titleOneOfEach: /*i18n*/ {
    id: "search.designation.titleOneOfEach",
    comment:
      "Heading of a list of courses when many of UW's course catalog tags are picked from several of the filter panel's groups (such as Breadth and Level), too many to name; removable filter chips under it name them. Each course has at least one picked tag of each group.",
    message: "Courses with a catalog tag from each group you chose",
  },
  name: /*i18n*/ {
    id: "search.designation.name",
    comment:
      "A designation of UW's course catalog: {category} is its plain label from a course page's 'Course details' rows (such as Breadth, already translated), then {value}, its value quoted from the catalog in English, such as Humanities. Used in the list's heading and its removable filter chip.",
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
      "Shown when a link names a list of courses that UW's course catalog no longer has, such as an old link to a Core GenEd list.",
    message: "This course catalog list doesn't exist anymore.",
  },
  searchAll: /*i18n*/ {
    id: "search.designation.searchAll",
    comment: "Button that opens search with every course.",
    message: "Search all courses",
  },
};
