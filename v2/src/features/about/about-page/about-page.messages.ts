export const aboutMessages = {
  title: /*i18n*/ { id: "about.title", message: "About" },
  description: /*i18n*/ {
    id: "about.description",
    message:
      "About Madgrades, an open-source project for UW-Madison course grade distributions.",
  },
  heading: /*i18n*/ { id: "about.heading", message: "About Madgrades" },
  aboutText: /*i18n*/ {
    id: "about.aboutText",
    message:
      "Madgrades makes UW-Madison's public grade reports searchable by course, subject, and instructor. It is free, open source, and maintained by UW-Madison students and alumni.",
  },
  help: /*i18n*/ { id: "about.help", message: "Get involved" },
  helpText: /*i18n*/ {
    id: "about.helpText",
    message: "Found a bug or have an idea? Email hello@madgrades.com.",
  },
  openSource: /*i18n*/ {
    id: "about.openSource",
    message:
      "Madgrades is <0>open source</0>. Pull requests are welcome: there are always features to add and bugs to fix.",
  },
  feedback: /*i18n*/ {
    id: "about.feedback",
    message: "Email hello@madgrades.com",
  },
  contributors: /*i18n*/ { id: "about.contributors", message: "Contributors" },
  data: /*i18n*/ { id: "about.data", message: "Data and accuracy" },
  dataSource: /*i18n*/ {
    id: "about.dataSource",
    message:
      "Madgrades republishes public records in the spirit of <0>open data</0>. The grades come from the UW-Madison Office of the Registrar's public <1>grade distribution reports</1>, parsed automatically by tools we have built.",
  },
  dataNotOfficial: /*i18n*/ {
    id: "about.dataNotOfficial",
    message:
      "Madgrades is not affiliated with or endorsed by UW-Madison, and this is not official university data.",
  },
  dataErrors: /*i18n*/ {
    id: "about.dataErrors",
    message:
      "Parsing, data extraction, and our other processing steps can go wrong. Some records have gaps, and courses or instructors may be mismatched. Check the registrar's official reports for anything important, and don't make decisions based on Madgrades alone.",
  },
  dataAsIs: /*i18n*/ {
    id: "about.dataAsIs",
    message: "The data is provided as-is, without warranty of any kind.",
  },
  dataReport: /*i18n*/ {
    id: "about.dataReport",
    message:
      "Found an error? <0>Open an issue on GitHub</0> or <1>email hello@madgrades.com</1>.",
  },
  methodology: /*i18n*/ { id: "about.methodology", message: "Methodology" },
  methodologyExtractHeading: /*i18n*/ {
    id: "about.methodologyExtractHeading",
    message: "PDF extraction and counts",
  },
  methodologyExtract: /*i18n*/ {
    id: "about.methodologyExtract",
    message:
      "Public UW-Madison Registrar grade distribution PDFs list section headcounts and grade percentages rounded to one decimal place. Our open-source extractor parses those PDFs into CSVs and reconstructs integer grade counts from the section total and percentages, so individual counts can differ by about one student due to source rounding. Sections too small for the Registrar to report (marked ***) are excluded rather than treated as zeros, so totals reflect only sections with published counts.",
  },
  methodologyMatchingHeading: /*i18n*/ {
    id: "about.methodologyMatchingHeading",
    message: "Cross-listed courses and instructors",
  },
  methodologyMatching: /*i18n*/ {
    id: "about.methodologyMatching",
    message:
      "Cross-listed sections are grouped into a single offering across all of their subjects so grades aggregate across subjects, courses, instructors, and terms without double-counting sections. Instructors are matched from UW-Madison's Departmental Instructional Reports and course schedules: co-taught sections credit each listed instructor, while TA-led or unattributed sections may not appear under a specific instructor.",
  },
  methodologyGpaHeading: /*i18n*/ {
    id: "about.methodologyGpaHeading",
    message: "GPA, non-GPA marks, and ranges",
  },
  methodologyGpa: /*i18n*/ {
    id: "about.methodologyGpa",
    message:
      "Avg GPA is the student-weighted mean of A to F grades on UW-Madison's 4-point scale (A 4.0, AB 3.5, B 3.0, BC 2.5, C 2.0, D 1.0, F 0). Non-GPA marks (S/U, CR/N, P, drops, incompletes, NW, NR, and Spring 2020 COVID SD/UD grades) are excluded from GPA. Cumulative totals cover every available term, so filtering to recent years helps when comparing courses whose grading changed over decades.",
  },
  methodologyScale: /*i18n*/ {
    id: "about.methodologyScale",
    message:
      "The letter hint beside an Avg GPA shows where it sits on that scale: ~B means within 0.1 of B (3.0), while B to AB means between 3.0 and 3.5.",
  },
  methodologyCadence: /*i18n*/ {
    id: "about.methodologyCadence",
    message:
      "Offering cadence (Fall & Spring, Fall only, Spring only, Summer, or Occasionally) comes from recent graded terms. Approximate students per year (~students/yr) averages recent graded enrollment across active years.",
  },
  methodologyProvenanceHeading: /*i18n*/ {
    id: "about.methodologyProvenanceHeading",
    message: "End-to-end provenance",
  },
  methodologyProvenance: /*i18n*/ {
    id: "about.methodologyProvenance",
    message:
      "Each course term is traced from its Registrar PDF page number through its extracted CSV line range into the database and onto every chart and table. Charts and term tables link directly to the archived PDF page, the source CSV rows, and a pre-filled issue report.",
  },
  methodologyAuditsHeading: /*i18n*/ {
    id: "about.methodologyAuditsHeading",
    message: "Audits and reporting errors",
  },
  methodologyAudits: /*i18n*/ {
    id: "about.methodologyAudits",
    message:
      "Extracted records go through periodic accuracy audits against the source Registrar PDFs. If a number, course, or instructor looks off, use the Report a data issue link on any chart or table, <0>open an issue on GitHub</0>, or <1>email hello@madgrades.com</1> so we can investigate and fix it.",
  },
  ads: /*i18n*/ { id: "about.ads", message: "Advertisements" },
  adsText: /*i18n*/ {
    id: "about.adsText",
    message:
      "Servers and the domain cost money. One ad on the search page pays for them. We don't sell other ad spots, but if you've built something for students, we're glad to link to it.",
  },
};
