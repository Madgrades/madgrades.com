export const sourceAttributionMessages = {
  label: /*i18n*/ {
    id: "sourceAttribution.label",
    message: "Source:",
    comment: "Label introducing the grade data source line under a chart.",
  },
  termPdfWithPages: /*i18n*/ {
    id: "sourceAttribution.termPdfWithPages",
    message: "{term} Grade Report ({pages})",
    comment:
      "Link to the Registrar Grade Report for one term with page number, such as 'Spring 2026 Grade Report (p. 110)'.",
  },
  termPdf: /*i18n*/ {
    id: "sourceAttribution.termPdf",
    message: "{term} Grade Report",
    comment:
      "Link to the Registrar Grade Report for one term when no page number is recorded.",
  },
  csv: /*i18n*/ {
    id: "sourceAttribution.csv",
    message: "CSV",
    comment: "Short link label for the cleaned grade CSV file.",
  },
  rawCsv: /*i18n*/ {
    id: "sourceAttribution.rawCsv",
    message: "Raw CSV",
    comment: "Short link label for the raw Registrar CSV file.",
  },
  registrarReports: /*i18n*/ {
    id: "sourceAttribution.registrarReports",
    message: "UW-Madison Registrar grade reports",
    comment:
      "Source credit in cumulative mode. Keep 'UW-Madison' untranslated.",
  },
  registrar: /*i18n*/ {
    id: "sourceAttribution.registrar",
    message: "UW-Madison Registrar",
    comment:
      "Short source credit paired with an expandable term sources count. Keep 'UW-Madison' untranslated.",
  },
  officeOfRegistrar: /*i18n*/ {
    id: "sourceAttribution.officeOfRegistrar",
    message: "UW-Madison Office of the Registrar",
    comment:
      "Full source credit for subject and instructor pages. Keep 'UW-Madison' untranslated.",
  },
  semestersWithSpan: /*i18n*/ {
    id: "sourceAttribution.semestersWithSpan",
    message: "{count, plural, one {# semester} other {# semesters}} ({span})",
    comment:
      "Semester count with date span in source attribution, such as '56 semesters (Fall 1996 to Spring 2026)'.",
  },
  semestersOnly: /*i18n*/ {
    id: "sourceAttribution.semestersOnly",
    message: "{count, plural, one {# semester} other {# semesters}}",
    comment:
      "Semester count in source attribution when no date span is available.",
  },
  methodology: /*i18n*/ {
    id: "sourceAttribution.methodology",
    message: "Methodology",
    comment: "Short link to /about#methodology in source attribution.",
  },
  termSourcesCount: /*i18n*/ {
    id: "sourceAttribution.termSourcesCount",
    message: "{count, plural, one {# term source} other {# term sources}}",
    comment:
      "Disclosure trigger showing how many per-term Registrar sources back a multi-term chart.",
  },
  rowPdfWithPages: /*i18n*/ {
    id: "sourceAttribution.rowPdfWithPages",
    message: "Grade Report {pages}",
    comment:
      "Compact Grade Report source link in an expanded term citation row, such as 'Grade Report p. 290'.",
  },
  rowPdf: /*i18n*/ {
    id: "sourceAttribution.rowPdf",
    message: "Grade Report",
    comment:
      "Compact Grade Report source link in an expanded term citation row without a page number.",
  },
  rowGpa: /*i18n*/ {
    id: "sourceAttribution.rowGpa",
    message: "{gpa} GPA from {counts}",
    comment:
      "A term's GPA and the A to F grade counts it is computed from, in a chart's term citation row, such as '3.38 GPA from A 12, AB 8, B 5, BC 2, C 1, D 0, F 1'.",
  },
  gradeCount: /*i18n*/ {
    id: "sourceAttribution.gradeCount",
    message: "{grade}\u00a0{count}",
    comment:
      "One letter grade and how many students got it, such as 'AB 8'. Keep the letter grade untranslated and the non-breaking space between them, so they never wrap apart.",
  },
  rowReportAria: /*i18n*/ {
    id: "sourceAttribution.rowReportAria",
    message: "Report a data issue for {term}",
    comment:
      "Accessible label for a per-term flag icon button in the expanded source citations list.",
  },
  selectedTerm: /*i18n*/ {
    id: "sourceAttribution.selectedTerm",
    message: "Selected",
    comment:
      "Subtle label marking the currently filtered term inside the expanded GPA by term citation list.",
  },
  pdfArchive: /*i18n*/ {
    id: "sourceAttribution.pdfArchive",
    message: "PDF archive",
    comment: "Link to the GitHub archive of Registrar grade PDFs.",
  },
  csvData: /*i18n*/ {
    id: "sourceAttribution.csvData",
    message: "CSV data",
    comment: "Link to the GitHub repository of grade CSV files.",
  },
  byTerm: /*i18n*/ {
    id: "sourceAttribution.byTerm",
    message: "By term",
    comment:
      "In-page link jumping to the GPA by term section when per-term sources exist.",
  },
  reportIssue: /*i18n*/ {
    id: "sourceAttribution.reportIssue",
    message: "Report a data issue",
    comment:
      "Disclosure trigger paired with data source links to report inaccurate or missing grade data.",
  },
  reportEmail: /*i18n*/ {
    id: "sourceAttribution.reportEmail",
    message: "Email hello@madgrades.com",
    comment: "Action link opening a pre-filled email report.",
  },
  reportGithub: /*i18n*/ {
    id: "sourceAttribution.reportGithub",
    message: "Open a GitHub issue",
    comment: "Action link opening a pre-filled GitHub issue report.",
  },
};
