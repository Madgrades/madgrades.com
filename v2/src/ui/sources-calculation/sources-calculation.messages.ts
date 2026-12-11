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
    message: "GPA calculation",
    comment: "Subheading above the MathML weighted GPA calculation.",
  },
  gpaHeadingScoped: /*i18n*/ {
    id: "sourcesCalculation.gpaHeadingScoped",
    message: "GPA calculation ({scope})",
    comment:
      "Subheading above the MathML weighted GPA calculation when scoped to a timeframe or filter, such as 'Weighted GPA (Last 5 yrs)'.",
  },
  excludedNonLetter: /*i18n*/ {
    id: "sourcesCalculation.excludedNonLetter",
    message:
      "Leaves out {count, plural, one {# grade} other {# grades}} outside A to F (S, U, CR, N, P, I, NW, NR and Other), which don't count toward GPA.",
    comment:
      "Note under the GPA equation stating how many non-letter grades were excluded.",
  },
  nonLetterHeading: /*i18n*/ {
    id: "sourcesCalculation.nonLetterHeading",
    message: "Grades outside A to F",
    comment:
      "Subheading in Sources & calculation for grades with no GPA (S, U, CR, N and the like), above the Registrar reports they come from.",
  },
  nonLetterHeadingScoped: /*i18n*/ {
    id: "sourcesCalculation.nonLetterHeadingScoped",
    message: "Grades outside A to F ({scope})",
    comment:
      "As sourcesCalculation.nonLetterHeading, scoped to a filter or timeframe, such as 'Non-letter grades (Cumulative, Fall 2014 to Spring 2026)'.",
  },
  nonLetterNote: /*i18n*/ {
    id: "sourcesCalculation.nonLetterNote",
    message:
      "{count, plural, one {# grade outside A to F (S, U, CR, N, P, I, NW, NR and Other). It doesn't count toward GPA.} other {# grades outside A to F (S, U, CR, N, P, I, NW, NR and Other). They don't count toward GPA.}}",
    comment:
      "Note under the non-letter grades subheading in Sources & calculation, for a scope with no A to F grades.",
  },
  redactedNote: /*i18n*/ {
    id: "sourcesCalculation.redactedNote",
    message:
      "The registrar hides grades for sections with fewer than 5 students (shown as ***), so they aren't counted.",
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
    message: "How we collect and check the data",
    comment:
      "Link to /about#methodology at the bottom of the sources disclosure.",
  },
};
