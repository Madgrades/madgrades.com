export const subjectPageMessages = {
  breadcrumb: /*i18n*/ {
    id: "subject.breadcrumb",
    message: "Breadcrumb",
    comment:
      "Accessible label for the breadcrumb trail above a subject heading.",
  },
  searchCourses: /*i18n*/ {
    id: "subject.searchCourses",
    message: "Search its courses",
  },
  description: /*i18n*/ {
    id: "subject.description",
    message:
      "{name}: UW Madison grade distribution, average GPA over time and every course in the subject.",
  },
  cumulative: /*i18n*/ { id: "subject.cumulative", message: "All courses" },
  allTime: /*i18n*/ {
    id: "subject.allTime",
    message: "All time",
    comment:
      "Baseline series label for the subject's all-time distribution when comparing against a recent timeframe.",
  },
  cardTitleCompare: /*i18n*/ {
    id: "subject.cardTitleCompare",
    message: "{baseline} vs. {selection}",
    comment:
      "Grade chart card header on a subject page when comparing all-time grades against a recent timeframe.",
  },
  compareToLast5Years: /*i18n*/ {
    id: "subject.compareToLast5Years",
    message: "vs. Last 5 yrs",
    comment:
      "Quiet chart toolbar toggle to overlay the subject's last 5 years against all time.",
  },
  hideLast5Years: /*i18n*/ {
    id: "subject.hideLast5Years",
    message: "Hide last 5 years comparison",
    comment:
      "Accessible label for the active last-5-years toggle link when clicking it turns the overlay off.",
  },
  compareToAllTime: /*i18n*/ {
    id: "subject.compareToAllTime",
    message: "vs. All time",
    comment:
      "Quiet chart toolbar toggle to overlay the subject's all-time distribution against a scoped timeframe.",
  },
  hideAllTime: /*i18n*/ {
    id: "subject.hideAllTime",
    message: "Hide all-time comparison",
    comment:
      "Accessible label for the active all-time toggle link when clicking it turns the overlay off.",
  },
  chartTitle: /*i18n*/ {
    id: "subject.chartTitle",
    message: "{subject}: all courses",
  },
  range: /*i18n*/ { id: "subject.range", message: "{first} to {last}" },
  courses: /*i18n*/ {
    id: "subject.courses",
    message: "Courses",
    comment: "Section heading for the course list on a subject page.",
  },
  courseCount: /*i18n*/ {
    id: "subject.courseCount",
    message: "{count, plural, one {# course} other {# courses}}",
    comment:
      "How many courses the subject catalog lists, not counting those folded under 'Not offered in the last 3 years'.",
  },
  offeredFilter: /*i18n*/ {
    id: "subject.offeredFilter",
    message: "Offered {term}",
    comment:
      "Toggle chip on a subject page to show only courses offered in the upcoming or latest term.",
  },
  usuallySeasonFilter: /*i18n*/ {
    id: "subject.usuallySeasonFilter",
    message: "{season, select, spring {Usually Spring} other {Usually Fall}}",
    comment:
      "Toggle chip on a subject page next to Offered <term> to filter to courses regularly offered in the following semester.",
  },
  levelHeading: /*i18n*/ {
    id: "subject.levelHeading",
    message:
      "{level, select, under100 {Under 100-level} l100 {100-level, intro} l200 {200-level} l300 {300-level} l400 {400-level} l500 {500-level} other {600-level and up}}",
    comment: "Course level group heading in a subject catalog.",
  },
  levelJump: /*i18n*/ {
    id: "subject.levelJump",
    message:
      "{level, select, under100 {<100} l100 {100s} l200 {200s} l300 {300s} l400 {400s} l500 {500s} other {600+}}",
    comment: "Short filter label for a course level group.",
  },
  filterCourses: /*i18n*/ {
    id: "subject.filterCourses",
    message: "Filter courses",
    comment:
      "Accessible label for the course filter controls on a subject page.",
  },
  filterLabel: /*i18n*/ {
    id: "subject.filterLabel",
    message: "Filter",
    comment:
      "Short visible label before the course filter toggle chips on a subject page.",
  },
  clearFilters: /*i18n*/ {
    id: "subject.clearFilters",
    message: "Clear",
    comment: "Link to clear active course filters on a subject page.",
  },
  noCoursesInTerm: /*i18n*/ {
    id: "subject.noCoursesInTerm",
    message: "No courses in this subject were offered in {term}.",
  },
  noMatchingCourses: /*i18n*/ {
    id: "subject.noMatchingCourses",
    message: "No courses match these filters.",
    comment:
      "Shown on a subject page when active level and term filters leave no courses.",
  },
  showAllCourses: /*i18n*/ {
    id: "subject.showAllCourses",
    message: "Show all courses",
  },
  showAllCount: /*i18n*/ {
    id: "subject.showAllCount",
    message: "Show all {count} courses",
    comment:
      "Button below a collapsed course list on a subject page to expand all courses.",
  },
  showFewer: /*i18n*/ {
    id: "subject.showFewer",
    message: "Show fewer",
    comment:
      "Button below an expanded course list on a subject page to collapse back to the initial courses.",
  },
  olderSummary: /*i18n*/ {
    id: "subject.olderSummary",
    message:
      "{count, plural, one {Not offered in the last 3 years (# course)} other {Not offered in the last 3 years (# courses)}}",
    comment:
      "Folded group at the bottom of a subject's course list: courses not taught in the last 3 academic years. Its count is not part of the course count beside the Courses heading.",
  },
  allOlderNote: /*i18n*/ {
    id: "subject.allOlderNote",
    message: "None of these courses have been offered since {term}.",
    comment:
      "Above a subject's course list when no course in it was taught in the last 3 academic years. {term} is when the newest of them last ran, such as Fall 2001.",
  },
  noGrades: /*i18n*/ {
    id: "subject.noGrades",
    message: "No grades have been reported for this subject.",
  },
};
