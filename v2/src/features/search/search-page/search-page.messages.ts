export const searchPageMessages = {
  pageTitle: /*i18n*/ {
    id: "search.pageTitle",
    message: "Search UW Madison Courses",
  },
  description: /*i18n*/ {
    id: "search.description",
    message:
      "Search UW Madison courses by number, subject, title or instructor.",
  },
  count: /*i18n*/ {
    id: "search.count",
    message: "{count, plural, one {# course} other {# courses}}",
  },
  countFor: /*i18n*/ {
    id: "search.countFor",
    comment:
      "The results heading for a search, such as: 583 courses for “psych”.",
    message:
      "{count, plural, one {# course for “{query}”} other {# courses for “{query}”}}",
  },
  exactFor: /*i18n*/ {
    id: "search.exactFor",
    comment:
      "The results heading when a search is a subject and course number that names a course, such as: Exact match for “bio 130”.",
    message:
      "{count, plural, one {Exact match for “{query}”} other {Exact matches for “{query}”}}",
  },
  otherCount: /*i18n*/ {
    id: "search.otherCount",
    comment:
      "The heading over the rest of a search's results, below its exact match, such as: 855 other courses.",
    message: "{count, plural, one {# other course} other {# other courses}}",
  },
  relevance: /*i18n*/ { id: "search.sort.relevance", message: "Best Match" },
  popular: /*i18n*/ { id: "search.sort.popular", message: "Most Graded" },
  quickFilters: /*i18n*/ {
    id: "search.quickFilters",
    comment: "Accessible label for the one-tap quick filter strip.",
    message: "Quick filters",
  },
  allCourses: /*i18n*/ {
    id: "search.quickFilter.all",
    comment: "Quick filter pill that resets filters to show all courses.",
    message: "All courses",
  },
  number: /*i18n*/ {
    id: "search.sort.number",
    message: "Number (Lowest First)",
  },
  numberDesc: /*i18n*/ {
    id: "search.sort.numberDesc",
    message: "Number (Highest First)",
  },
  levelBand: /*i18n*/ {
    id: "search.level.band",
    comment: "Course number band, such as 100s or 300s.",
    message: "{level}s",
  },
  levelGrad: /*i18n*/ {
    id: "search.level.grad",
    comment: "700-level and above graduate courses.",
    message: "700+",
  },
  anyTime: /*i18n*/ { id: "search.offering.any", message: "Any time" },
  offeredTerm: /*i18n*/ {
    id: "search.offering.term",
    comment: "Filter option for courses offered in a specific term.",
    message: "Offered {term}",
  },
  offeringEveryTerm: /*i18n*/ {
    id: "search.offering.everyTerm",
    message: "Fall & Spring",
  },
  offeringFall: /*i18n*/ {
    id: "search.offering.fall",
    message: "Usually fall",
  },
  offeringSpring: /*i18n*/ {
    id: "search.offering.spring",
    message: "Usually spring",
  },
  offeringSummer: /*i18n*/ {
    id: "search.offering.summer",
    message: "Summer",
  },
  taughtByRange: /*i18n*/ {
    id: "search.matchedInstructor.range",
    comment: "Detail line on a course card that matched via an instructor.",
    message: "Taught by {name} ({firstYear} to {lastYear})",
  },
  taughtByYear: /*i18n*/ {
    id: "search.matchedInstructor.year",
    comment:
      "Detail line on a course card when the instructor taught one year.",
    message: "Taught by {name} ({year})",
  },
  corrected: /*i18n*/ {
    id: "search.corrected",
    message: "Showing results for {query}",
  },
  empty: /*i18n*/ {
    id: "search.empty",
    message: "No courses match. Try fewer words or filters.",
  },
  clearFilters: /*i18n*/ {
    id: "search.clearFilters",
    message: "Clear filters",
  },
};
