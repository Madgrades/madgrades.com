export const instructorPageMessages = {
  description: /*i18n*/ {
    id: "instructor.description",
    message:
      "{name}: UW Madison grade distribution, average GPA over time and courses taught.",
  },
  cumulative: /*i18n*/ { id: "instructor.cumulative", message: "All courses" },
  chartTitle: /*i18n*/ {
    id: "instructor.chartTitle",
    message: "{instructor}: all courses",
  },
  range: /*i18n*/ { id: "instructor.range", message: "{first} to {last}" },
  searchCourses: /*i18n*/ {
    id: "instructor.searchCourses",
    message: "Search their courses",
  },
  courses: /*i18n*/ { id: "instructor.courses", message: "Courses taught" },
  courseDetail: /*i18n*/ {
    id: "instructor.courseDetail",
    message: "GPA {gpa}, {years}",
    comment:
      "Under a course on the instructor page: their GPA in it and the years they taught it.",
  },
  courseDetailNoGpa: /*i18n*/ {
    id: "instructor.courseDetailNoGpa",
    message: "No A to F grades, {years}",
    comment:
      "Under a course whose grade reports had no A to F grades, then the years taught.",
  },
  years: /*i18n*/ {
    id: "instructor.years",
    message: "{first} to {last}",
    comment: "The first and last years an instructor taught a course.",
  },
  courseYearsGrades: /*i18n*/ {
    id: "instructor.courseYearsGrades",
    message:
      "{years}, {few, select, yes {only {count, plural, one {# grade} other {# grades}}} other {{count, plural, one {# grade} other {# grades}}}}",
    comment:
      "Under a course on the instructor page: the years they taught it and how many A to F grades its tiny chart rests on, such as '2019 to 2024, 1,240 grades'. Under 30 grades the chart is faded and it reads 'only 12 grades'.",
  },
  matching: /*i18n*/ {
    id: "instructor.matching",
    message:
      "Classes are matched to instructors automatically and can be wrong. <0>How to get a mistake fixed</0>.",
    comment:
      "Note below an instructor page's grades. The link goes to the corrections part of the terms of use.",
  },
  noGrades: /*i18n*/ {
    id: "instructor.noGrades",
    message: "No grades have been reported for this instructor.",
  },
  unknownName: /*i18n*/ {
    id: "instructor.unknownName",
    message: "(Unknown name)",
  },
  showAllCourses: /*i18n*/ {
    id: "instructor.showAllCourses",
    message: "Show all {count} courses",
    comment:
      "Button below a long Courses taught list on an instructor page to expand all courses.",
  },
  showFewer: /*i18n*/ {
    id: "instructor.showFewer",
    message: "Show fewer",
    comment:
      "Button below an expanded Courses taught list on an instructor page to collapse back to the initial courses.",
  },
};
