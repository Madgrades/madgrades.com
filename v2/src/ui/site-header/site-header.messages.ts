export const siteHeaderMessages = {
  home: /*i18n*/ { id: "header.home", message: "Madgrades home" },
  courses: /*i18n*/ { id: "header.courses", message: "Courses" },
  subjects: /*i18n*/ { id: "header.subjects", message: "Subjects" },
  instructors: /*i18n*/ { id: "header.instructors", message: "Instructors" },
  semesters: /*i18n*/ { id: "header.semesters", message: "Semesters" },
  about: /*i18n*/ { id: "header.about", message: "About" },
  shortlist: /*i18n*/ { id: "header.shortlist", message: "Shortlist" },
  menu: /*i18n*/ { id: "header.menu", message: "Menu" },
  navigation: /*i18n*/ { id: "header.navigation", message: "Main" },
  openSearch: /*i18n*/ { id: "header.openSearch", message: "Search courses" },
  closeSearch: /*i18n*/ { id: "header.closeSearch", message: "Close search" },
  useClassic: /*i18n*/ {
    id: "header.useClassic",
    message: "Use classic Madgrades",
    comment:
      'Row in the phone menu on the beta and while the new design rolls out: goes back to the previous design. "Classic Madgrades" is the previous design\'s name.',
  },
  labs: /*i18n*/ {
    id: "header.labs",
    message: "Labs",
    comment:
      "Short pill in the header while this visitor has experimental features turned on, beside the number of them; links to the Labs page. Keep very short.",
  },
  labsOn: /*i18n*/ {
    id: "header.labsOn",
    message:
      "{count, plural, one {Labs #: # experiment on} other {Labs #: # experiments on}}",
    comment:
      "Read by screen readers for the header's Labs pill; links to the list of experimental features this visitor turned on. Start with the pill's visible text (the Labs label and the number), so voice control users can say what they see.",
  },
};
