export const sourcesCalculationMessages = {
  heading: /*i18n*/ {
    id: "sourcesCalculation.heading",
    message: "Sources & calculation",
    comment:
      "Collapsible disclosure trigger at the bottom of a course page showing GPA math and Registrar source reports.",
  },
  reportCount: /*i18n*/ {
    id: "sourcesCalculation.reportCount",
    message: "{count, plural, one {# grade report} other {# grade reports}}",
    comment:
      "Quiet count of summed Registrar term reports shown beside the Sources & calculation trigger.",
  },
  gpaHeading: /*i18n*/ {
    id: "sourcesCalculation.gpaHeading",
    message: "Weighted GPA",
    comment: "Subheading above the MathML weighted GPA calculation.",
  },
  gpaHeadingScoped: /*i18n*/ {
    id: "sourcesCalculation.gpaHeadingScoped",
    message: "Weighted GPA ({scope})",
    comment:
      "Subheading above the MathML weighted GPA calculation when scoped to a timeframe or filter, such as 'Weighted GPA (Last 5 yrs)'.",
  },
  excludedNonLetter: /*i18n*/ {
    id: "sourcesCalculation.excludedNonLetter",
    message:
      "Excludes {count, plural, one {# non-letter grade} other {# non-letter grades}} (S, U, CR, N, P, I, NW, NR, Other).",
    comment:
      "Note under the GPA equation stating how many non-letter grades were excluded.",
  },
  nonLetterHeading: /*i18n*/ {
    id: "sourcesCalculation.nonLetterHeading",
    message: "Non-letter grades",
    comment:
      "Subheading in Sources & calculation for grades with no GPA (S, U, CR, N and the like), above the Registrar reports they come from.",
  },
  nonLetterHeadingScoped: /*i18n*/ {
    id: "sourcesCalculation.nonLetterHeadingScoped",
    message: "Non-letter grades ({scope})",
    comment:
      "As sourcesCalculation.nonLetterHeading, scoped to a filter or timeframe, such as 'Non-letter grades (Cumulative, Fall 2014 to Spring 2026)'.",
  },
  nonLetterNote: /*i18n*/ {
    id: "sourcesCalculation.nonLetterNote",
    message:
      "{count, plural, one {# non-letter grade (S, U, CR, N, P, I, NW, NR, Other); it counts toward no GPA.} other {# non-letter grades (S, U, CR, N, P, I, NW, NR, Other); they count toward no GPA.}}",
    comment:
      "Note under the non-letter grades subheading in Sources & calculation, for a scope with no A to F grades.",
  },
  redactedNote: /*i18n*/ {
    id: "sourcesCalculation.redactedNote",
    message:
      "Sections with fewer than 5 students are redacted (***) by the Registrar.",
    comment:
      "Note under the GPA equation explaining Registrar FERPA redaction of small sections.",
  },
  sourcesHeading: /*i18n*/ {
    id: "sourcesCalculation.sourcesHeading",
    message: "UW-Madison Office of the Registrar grade reports ({count})",
    comment:
      "Subheading introducing the list of summed Registrar PDF and CSV term reports. Keep 'UW-Madison' untranslated.",
  },
  methodologyLink: /*i18n*/ {
    id: "sourcesCalculation.methodologyLink",
    message: "Methodology and data notes",
    comment:
      "Link to /about#methodology at the bottom of the sources disclosure.",
  },
};
