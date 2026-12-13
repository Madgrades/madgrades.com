export const gpaTrendMessages = {
  course: /*i18n*/ {
    id: "gpaTrend.courseAverages",
    message:
      "Average GPA went from about {start} ({startYears}) to about {end} ({endYears}).",
    comment:
      "Caption under the GPA by term chart's trend line: the course's average GPA over its first and last three years of grades, such as 'Average GPA went from about 2.7 (1996 to 1998) to about 3.2 (2024 to 2026).' The GPAs are rounded to 0.05; the years in brackets come from gpaTrend.years.",
  },
  fewGrades: /*i18n*/ {
    id: "gpaTrend.fewGradesEnds",
    message:
      "{ends, select, both {The {startYears} and {endYears} averages rest on only {start} and {end} grades, so the change may be partly chance.} start {The {startYears} average rests on only {start} grades, so the change may be partly chance.} other {The {endYears} average rests on only {end} grades, so the change may be partly chance.}}",
    comment:
      "Sentence after the trend caption's averages when one or both rest on fewer than 100 A to F grades, naming only the thin ones, such as 'The 1996 to 1999 average rests on only 64 grades, so the change may be partly chance.' {startYears} and {endYears} are year spans from gpaTrend.years; {start} and {end} are the grade counts behind the first and last years' averages.",
  },
  years: /*i18n*/ {
    id: "gpaTrend.years",
    message: "{first} to {last}",
    comment:
      "A span of calendar years in the GPA trend caption and its footnote, such as '1996 to 1998'.",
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
};
