export const gpaTrendMessages = {
  course: /*i18n*/ {
    id: "gpaTrend.course",
    message:
      "GPA {direction, select, rose {rose} other {fell}} from about {start} to {end} between {firstYear} and {lastYear}.",
    comment:
      "Caption under the GPA by term chart, read off its trend line, such as 'GPA rose from about 2.7 to 3.2 between 1996 and 2026.' The GPAs are rounded to 0.05.",
  },
  campus: /*i18n*/ {
    id: "gpaTrend.campus",
    message:
      "Across all UW courses it {direction, select, rose {rose about {change}} fell {fell about {change}} other {stayed about the same}} in that time.",
    comment:
      "Second sentence of the trend caption: how the average GPA of every UW-Madison course changed over the same years, such as 'Across all UW courses it rose about 0.3 in that time.'",
  },
  pandemic: /*i18n*/ {
    id: "gpaTrend.pandemic",
    message: "COVID-19 semesters",
    comment:
      "Short label over the shaded Spring 2020 to Spring 2021 terms on the GPA by term chart, when grading rules were different. Keep it short.",
  },
};
