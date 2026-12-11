export const gradeChartMessages = {
  axis: /*i18n*/ { id: "gradeChart.axis", message: "Students (%)" },
  grade: /*i18n*/ { id: "gradeChart.grade", message: "Grade" },
  shareSingle: /*i18n*/ { id: "gradeChart.shareSingle", message: "Share" },
  countSingle: /*i18n*/ { id: "gradeChart.countSingle", message: "Students" },
  share: /*i18n*/ { id: "gradeChart.share", message: "{name}: share" },
  count: /*i18n*/ { id: "gradeChart.count", message: "{name}: students" },
  bar: /*i18n*/ {
    id: "gradeChart.bar",
    message: "{grade}: {share} ({count} students)",
  },
  legend: /*i18n*/ { id: "gradeChart.legend", message: "{name} · {gpa} GPA" },
  legendNonLetter: /*i18n*/ {
    id: "gradeChart.legendNonLetter",
    message:
      "{count, plural, one {{name}: # grade outside A to F} other {{name}: # grades outside A to F}}",
    comment:
      "Legend entry of a chart comparing two series' non-letter grades (S, U, CR, N and the like), such as 'Cumulative · 5,175 non-letter grades'.",
  },
  axisNonLetter: /*i18n*/ {
    id: "gradeChart.axisNonLetter",
    message: "Grades outside A to F (%)",
    comment:
      "Y-axis title of a chart of non-letter grades: each bar is a share of the series' non-letter grades.",
  },
  noLettersToCompare: /*i18n*/ {
    id: "gradeChart.noLettersToCompare",
    message: "{name} has no A to F grades to compare.",
    comment:
      "Note under a comparison chart when one side has no letter grades, such as 'KEVIN STRANG has no A to F grades to compare.'",
  },
  noNonLetterToCompare: /*i18n*/ {
    id: "gradeChart.noNonLetterToCompare",
    message: "{name} has no grades outside A to F to compare.",
    comment:
      "Note under a chart of a selection's non-letter grades when the series it is compared with has none.",
  },
  modeSpans: /*i18n*/ {
    id: "gradeChart.modeSpans",
    message:
      "A to F grades are from {letter}. Grades outside A to F are from {nonLetter}.",
    comment:
      "Under a chart of a course that switched grading mode: the terms each kind of grade comes from, such as 'A to F grades from Spring 1997 to Spring 2009; non-letter grades from Fall 2008 to Spring 2016.'",
  },
  modeSpansScoped: /*i18n*/ {
    id: "gradeChart.modeSpansScoped",
    message:
      "{name}: A to F grades are from {letter}. Grades outside A to F are from {nonLetter}.",
    comment:
      "As gradeChart.modeSpans, naming the series in a comparison, such as 'RICHARD MOSS: A to F grades from Spring 2007 to Spring 2009; non-letter grades from Fall 2009 to Spring 2011.'",
  },
  sourcesFootnoteAria: /*i18n*/ {
    id: "gradeChart.sourcesFootnoteAria",
    message: "View the GPA calculation for {name}",
    comment:
      "Accessible label for the superscript dagger beside a chart legend's GPA, such as 'Cumulative · 2.88 GPA †'; it opens that GPA's calculation in Sources & calculation.",
  },
  empty: /*i18n*/ {
    id: "gradeChart.empty",
    message: "No grades for this selection.",
  },
};
