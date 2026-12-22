export const searchFiltersMessages = {
  title: /*i18n*/ { id: "searchFilters.title", message: "Filters" },
  sortBy: /*i18n*/ { id: "searchFilters.sortBy", message: "Sort by" },
  subjects: /*i18n*/ { id: "searchFilters.subjects", message: "Subjects" },
  instructors: /*i18n*/ {
    id: "searchFilters.instructors",
    message: "Instructors",
  },
  courseNumber: /*i18n*/ {
    id: "searchFilters.courseNumber",
    message: "Course number",
    comment:
      "Heading of the search filter that picks courses by the hundreds of their number: 100s, 200s and so on up to 700+. Not the catalog's Level (Elementary, Intermediate, Advanced).",
  },
  whenOffered: /*i18n*/ {
    id: "searchFilters.whenOffered",
    message: "When offered",
  },
  whenOfferedHelp: /*i18n*/ {
    id: "searchFilters.whenOfferedHelp",
    message: "Based on the last 3 academic years of course schedules.",
    comment:
      "Help tooltip beside the When offered filter explaining the window used to classify cadence labels.",
  },
  apply: /*i18n*/ { id: "searchFilters.apply", message: "Apply filters" },
  catalogTags: /*i18n*/ {
    id: "searchFilters.catalogTags",
    message: "Course catalog tags",
    comment:
      "Heading of a group of search filters for the labels UW-Madison's course catalog (the Guide) gives courses, such as Gen Ed, Breadth and Level, each a collapsible list of checkboxes.",
  },
  catalogTagsSelected: /*i18n*/ {
    id: "searchFilters.catalogTagsSelected",
    message: "{count, plural, one {# selected} other {# selected}}",
    comment:
      "Beside a collapsible group of catalog tag checkboxes, such as Breadth, saying how many of its boxes are checked, such as '2 selected'.",
  },
  catalogTagsMeanings: /*i18n*/ {
    id: "searchFilters.catalogTagsMeanings",
    message:
      "What these tags mean: {year} course catalog, pages {first}\u2060–\u2060{last}",
    comment:
      "Source link under the catalog tag filters, opening Madgrades' archived copy of UW-Madison's course catalog (the Guide) PDF at the pages that define the tags, such as 'What these tags mean: 2026–27 course catalog, pages 4–6'. {year} is an academic year; {first} and {last} are page numbers.",
  },
  commQrGroup: /*i18n*/ {
    id: "searchFilters.group.commQr",
    message: "Communication and Quantitative Reasoning",
    comment:
      "Name of a group of catalog tag filters holding UW-Madison's Communication A and B and Quantitative Reasoning A and B requirements, which the course catalog lists under one category.",
  },
};

// One plain line under a group of catalog tag filters whose name isn't
// obvious, from the definitions in the catalog's Course Designations pages
// (2026-27 courses.pdf, pages 4 to 6). Keyed by the category as the catalog
// prints it; a group with no entry shows no line.
export const catalogTagGroupGlosses = {
  "Comm QR": /*i18n*/ {
    id: "searchFilters.groupGloss.commQr",
    message:
      "Requirements in writing and speaking, and in math, statistics or logic",
    comment:
      "One line under the 'Communication and Quantitative Reasoning' group of search filters saying what the requirements are.",
  },
  Breadth: /*i18n*/ {
    id: "searchFilters.groupGloss.breadth",
    message: "Areas of study some schools and colleges require you to cover",
    comment:
      "One line under the 'Breadth' group of search filters saying what breadth designations are for.",
  },
  Level: /*i18n*/ {
    id: "searchFilters.groupGloss.level",
    message:
      "How advanced the course is, as the College of Letters & Science rates it",
    comment:
      "One line under the catalog's 'Level' group of search filters (Elementary, Intermediate, Advanced), which is not the course number.",
  },
  "L&S Credit": /*i18n*/ {
    id: "searchFilters.groupGloss.lsCredit",
    message:
      "Liberal arts and science credit in the College of Letters & Science",
    comment:
      "One line under the 'L&S credit' group of search filters saying what L&S stands for.",
  },
  "Frgn Lang": /*i18n*/ {
    id: "searchFilters.groupGloss.language",
    message: "Courses in a language other than English, by semester of study",
    comment: "One line under the 'Language' group of search filters.",
  },
  Honors: /*i18n*/ {
    id: "searchFilters.groupGloss.honors",
    message: "Whether and how the course gives honors credit",
    comment: "One line under the 'Honors' group of search filters.",
  },
  "Grad 50%": /*i18n*/ {
    id: "searchFilters.groupGloss.graduate",
    message: "Counts toward the Graduate School's 50% graduate coursework rule",
    comment: "One line under the 'Graduate work' group of search filters.",
  },
  Workplace: /*i18n*/ {
    id: "searchFilters.groupGloss.workplace",
    message: "Links workplace experience to learning in an academic program",
    comment: "One line under the 'Workplace' group of search filters.",
  },
};
