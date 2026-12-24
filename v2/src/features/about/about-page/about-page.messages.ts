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
    message: "How we read the reports",
  },
  methodologyExtract: /*i18n*/ {
    id: "about.methodologyExtract",
    message:
      "The UW-Madison Registrar's public grade reports are PDFs that list each section's size and the percentage of each grade, rounded to one decimal place. Our open-source tools turn each PDF into a spreadsheet (CSV) and work out each grade's count from the section size and percentages, so a count can be off by about one student. The registrar hides grades for sections too small to report (marked ***); we leave those sections out instead of counting them as zero.",
  },
  methodologyMatchingHeading: /*i18n*/ {
    id: "about.methodologyMatchingHeading",
    message: "Cross-listed courses and instructors",
  },
  methodologyMatching: /*i18n*/ {
    id: "about.methodologyMatching",
    message:
      "A course listed under several subjects (cross-listed) is counted once, with the same grades on each subject's page. Instructors come from UW-Madison's teaching reports and course schedules: a co-taught section counts for each instructor, and sections led by a TA or with no instructor listed may not show under anyone.",
  },
  methodologyGpaHeading: /*i18n*/ {
    id: "about.methodologyGpaHeading",
    message: "How GPA is calculated",
  },
  methodologyGpa: /*i18n*/ {
    id: "about.methodologyGpa",
    message:
      "Average GPA counts each A to F grade on UW-Madison's 4-point scale (A 4.0, AB 3.5, B 3.0, BC 2.5, C 2.0, D 1.0, F 0) and divides by the number of those grades. Grades outside A to F (S/U, CR/N, P, drops, incompletes, NW, NR, and Spring 2020 COVID SD/UD grades) don't count toward GPA. \"All time\" covers every semester we have, so pick recent years when comparing courses whose grading changed over the decades.",
  },
  methodologyScale: /*i18n*/ {
    id: "about.methodologyScale",
    message:
      'The letter beside an Avg GPA shows where it sits on that scale: ~B means within 0.1 of B (3.0), and "between B and AB" means between 3.0 and 3.5.',
  },
  methodologyCadence: /*i18n*/ {
    id: "about.methodologyCadence",
    message:
      '"When it\'s offered" (Fall & Spring, Fall, Spring, Summer, or Occasionally) comes from the semesters a course ran in recently. "Students graded/yr" is the average number of students who got a grade in the course each year, over the recent years it ran.',
  },
  methodologyProvenanceHeading: /*i18n*/ {
    id: "about.methodologyProvenanceHeading",
    message: "Where each number comes from",
  },
  methodologyProvenance: /*i18n*/ {
    id: "about.methodologyProvenance",
    message:
      "Every chart and table links to the exact page of the registrar's PDF it came from, the CSV rows we read from that page, and a form to report a mistake.",
  },
  methodologyAuditsHeading: /*i18n*/ {
    id: "about.methodologyAuditsHeading",
    message: "Audits and reporting errors",
  },
  methodologyAudits: /*i18n*/ {
    id: "about.methodologyAudits",
    message:
      "We regularly check the data against the registrar's PDFs. If a number, course, or instructor looks off, use the Report a data issue link on any chart or table, <0>open an issue on GitHub</0>, or <1>email hello@madgrades.com</1> so we can look into it and fix it.",
  },
  ads: /*i18n*/ { id: "about.ads", message: "Advertisements" },
  adsText: /*i18n*/ {
    id: "about.adsText",
    message:
      "Servers and the domain cost money. Ads on the search and course pages pay for them. We don't sell other ad spots, but if you've built something for students, we're glad to link to it.",
  },
};
