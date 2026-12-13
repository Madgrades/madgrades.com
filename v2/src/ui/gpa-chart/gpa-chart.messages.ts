export const gpaChartMessages = {
  cardTitle: /*i18n*/ {
    id: "gpaChart.cardTitle",
    message: "GPA by term",
    comment: "The header of the card holding the GPA over time chart.",
  },
  axis: /*i18n*/ { id: "gpaChart.axis", message: "Average GPA" },
  term: /*i18n*/ { id: "gpaChart.term", message: "Term" },
  noGrades: /*i18n*/ { id: "gpaChart.noGrades", message: "No grades" },
  tipValue: /*i18n*/ {
    id: "gpaChart.tipValue",
    message: "{name}: {gpa} ({count, plural, one {# grade} other {# grades}})",
    comment:
      "A term's line in the GPA by term chart's tip: the series, its average GPA and how many A to F grades it averages, such as 'All instructors: 3.17 (412 grades)'.",
  },
  tipFewGrades: /*i18n*/ {
    id: "gpaChart.tipFewGrades",
    message:
      "{name}: {gpa} (only {count, plural, one {# grade} other {# grades}})",
    comment:
      "The same tip line when the GPA rests on fewer than 30 A to F grades, so it is less certain; its dot is drawn hollow.",
  },
  tipNoGrades: /*i18n*/ {
    id: "gpaChart.tipNoGrades",
    message: "{name}: no grades",
  },
  tableGrades: /*i18n*/ {
    id: "gpaChart.tableGrades",
    message: "Grades",
    comment:
      "Column header in GPA by term's table: how many A to F grades each term's GPA rests on.",
  },
  tableGradesInline: /*i18n*/ {
    id: "gpaChart.tableGradesInline",
    message: "{n, plural, one {{count} grade} other {{count} grades}}",
    comment:
      "Under a GPA in a two-series table on a phone: how many A to F grades it rests on; {n} is the exact number for the plural, {count} the same number compact, such as '1.2K'.",
  },
  tableGradesOf: /*i18n*/ {
    id: "gpaChart.tableGradesOf",
    message: "{name} grades",
    comment:
      "The same column header when the table compares two series, such as 'Whole course grades'.",
  },
  keyWindow: /*i18n*/ {
    id: "gpaChart.keyWindow",
    message: "Your timeframe",
    comment:
      "Key under GPA by term beside a tinted swatch: the terms in the chosen timeframe, drawn over a tint; terms outside it are dimmed. Keep it short.",
  },
  keyFew: /*i18n*/ {
    id: "gpaChart.keyFew",
    message: "Under {count} grades",
    comment:
      "Key under GPA by term beside a hollow dot or faded bar: a term whose GPA rests on fewer than {count} (30) A to F grades, so it is less certain. Keep it short.",
  },
  summary: /*i18n*/ {
    id: "gpaChart.summary",
    message: "Average GPA by term, from {first} to {last}.",
  },
  source: /*i18n*/ {
    id: "gpaChart.source",
    message: "Source",
    comment: "Table column header for per-term PDF and CSV source links.",
  },
  sourcePdfWithPages: /*i18n*/ {
    id: "gpaChart.sourcePdfWithPages",
    message: "Grade Report {pages}",
    comment:
      "Compact Grade Report source link in a term row, such as 'Grade Report p. 110'.",
  },
  sourcePdf: /*i18n*/ {
    id: "gpaChart.sourcePdf",
    message: "Grade Report",
    comment:
      "Compact Grade Report source link in a term row without a page number.",
  },
  sourceCsv: /*i18n*/ {
    id: "gpaChart.sourceCsv",
    message: "CSV",
    comment: "Compact CSV source link in a term row.",
  },
  sourceReportTitle: /*i18n*/ {
    id: "gpaChart.sourceReportTitle",
    message: "Report a data issue",
    comment:
      "Tooltip title for the per-term flag icon button in the GPA by term table.",
  },
  termCiteAria: /*i18n*/ {
    id: "gpaChart.termCiteAria",
    message: "View {term}'s GPA calculation and sources",
    comment:
      "Accessible label for the § mark beside a term's GPA in the GPA by term table; it opens that term's row, with its grade counts and Registrar report, in the chart's sources.",
  },
  sourceReportAria: /*i18n*/ {
    id: "gpaChart.sourceReportAria",
    message: "Report a data issue for {term}",
    comment:
      "Accessible label for a per-term flag icon button in the GPA by term table.",
  },
  filterTerm: /*i18n*/ {
    id: "gpaChart.filterTerm",
    message: "Filter by {term}",
    comment:
      "Accessible label for clicking a term bar or dot on a course page.",
  },
  clearTerm: /*i18n*/ {
    id: "gpaChart.clearTerm",
    message: "Showing {term}, clear term filter",
    comment:
      "Accessible label for clicking the currently selected term to clear it.",
  },
  tapAgainFilter: /*i18n*/ {
    id: "gpaChart.tapAgainFilter",
    message: "Tap again to filter",
    comment:
      "Short cue inside a pinned touch tooltip telling the user a second tap filters by that term.",
  },
  tapAgainClear: /*i18n*/ {
    id: "gpaChart.tapAgainClear",
    message: "Tap again to clear",
    comment:
      "Short cue inside a pinned touch tooltip telling the user a second tap clears the active term filter.",
  },
};
