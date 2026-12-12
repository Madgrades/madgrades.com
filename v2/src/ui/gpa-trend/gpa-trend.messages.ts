export const gpaTrendMessages = {
  course: /*i18n*/ {
    id: "gpaTrend.courseAverages",
    message:
      "Average GPA went from about {start} ({startYears}) to about {end} ({endYears}).",
    comment:
      "Caption under the GPA by term chart's trend line: the course's average GPA over its first and last three years of grades (more at an end with under 30 grades), such as 'Average GPA went from about 2.7 (1996 to 1998) to about 3.2 (2024 to 2026).' The GPAs are rounded to 0.05; the years in brackets come from gpaTrend.years.",
  },
  years: /*i18n*/ {
    id: "gpaTrend.years",
    message: "{first} to {last}",
    comment:
      "A span of calendar years in the GPA trend caption and its footnote, such as '1996 to 1998'.",
  },
  yearsFew: /*i18n*/ {
    id: "gpaTrend.yearsFew",
    message: "{years}, only {count, plural, one {# grade} other {# grades}}",
    comment:
      "The bracket after one end of the GPA trend caption when that end's average rests on under 30 A to F grades, such as '1999 to 2004, only 18 grades'. {years} is from gpaTrend.years or one year.",
  },
  campus: /*i18n*/ {
    id: "gpaTrend.campus",
    message:
      "Across all UW courses it {direction, select, rose {rose about {change}} fell {fell about {change}} other {stayed about the same}} in that time.",
    comment:
      "Second sentence of the trend caption: how the average GPA of every UW-Madison course changed over the same years, such as 'Across all UW courses it rose about 0.3 in that time.'",
  },
  campusFootnoteAria: /*i18n*/ {
    id: "gpaTrend.campusFootnoteAria",
    message: "How the all UW courses figure is worked out",
    comment:
      "Screen-reader label of the footnote mark (a dagger) after the trend caption's 'Across all UW courses' sentence.",
  },
  campusHeading: /*i18n*/ {
    id: "gpaTrend.campusHeading",
    message: "All UW courses ({startYears} and {endYears})",
    comment:
      "Heading of the footnote explaining the trend caption's campus figure, such as 'All UW courses (1996 to 1998 and 2024 to 2026)'.",
  },
  campusPeriod: /*i18n*/ {
    id: "gpaTrend.campusPeriod",
    message: "Every A to F grade in every UW course, {years}",
    comment:
      "Small heading above one GPA calculation in the campus footnote, such as 'Every A to F grade in every UW course, 1996 to 1998'.",
  },
  campusChange: /*i18n*/ {
    id: "gpaTrend.campusChange",
    message:
      "The caption gives the later GPA minus the earlier one, rounded to 0.05.",
    comment:
      "Note at the end of the campus footnote: how the caption's 'rose about 0.35' comes from the two GPAs above it.",
  },
  pandemic: /*i18n*/ {
    id: "gpaTrend.pandemic",
    message: "COVID-19 semesters",
    comment:
      "Short label over the shaded Spring 2020 to Spring 2021 terms on the GPA by term chart, when grading rules were different. Keep it short.",
  },
};
