export const courseTagsMessages = {
  rank: /*i18n*/ {
    id: "courseTags.rank",
    message: "<0>#{rank}</0> at UW by enrollment ({year})",
    comment:
      "A small tag under a course's grade chart for UW's 100 largest courses, such as '#2 at UW by enrollment (2025–26)'. <0>…</0> wraps the rank, which is shown in bold. {year} is an academic year such as 2025–26.",
  },
  rankSource: /*i18n*/ {
    id: "courseTags.rankSource",
    message:
      "{students, plural, one {# student was} other {# students were}} enrolled on the 10th day of class, fall and spring {year} together.",
    comment:
      "The first line that opens under the enrollment rank tag, above its source. {year} is an academic year such as 2025–26.",
  },
  rankCount: /*i18n*/ {
    id: "courseTags.rankCount",
    message:
      "This count comes from UW's enrollment report, so it differs from the counts of grades and of students enrolled each term elsewhere on this page.",
    comment:
      "The second line under the enrollment rank tag. UW's enrollment report is the list of its 100 largest courses published by UW–Madison's office of Data, Academic Planning & Institutional Research.",
  },
  savedCopy: /*i18n*/ {
    id: "courseTags.savedCopy",
    message: "Saved copy",
    comment:
      "Source link to Madgrades' archived copy of a document (the Guide's PDF or UW's enrollment report), beside the link to the original.",
  },
  rankDocument: /*i18n*/ {
    id: "courseTags.rankDocument",
    message: "UW enrollment report, {year}",
    comment:
      "Source link under the enrollment rank tag's note, to the university's published list of its 100 largest courses (from UW–Madison's office of Data, Academic Planning & Institutional Research). Kept short so the 'Saved copy' link fits on the same line. {year} is an academic year such as 2025–26.",
  },
  catalogTitle: /*i18n*/ {
    id: "courseTags.catalogTitle",
    message: "In UW's {year} course Guide",
    comment:
      "Small heading over a course's catalog tags (such as 'Breadth: Humanities'), quoted from UW's course catalog, the Guide. {year} is an academic year such as 2026–27.",
  },
  catalogTags: /*i18n*/ {
    id: "courseTags.catalogTags",
    message: "What the Guide says this course counts toward",
    comment: "Screen-reader label of the list of a course's catalog tags.",
  },
  breadth: /*i18n*/ {
    id: "courseTags.breadth",
    message: "Breadth: {value}",
    comment:
      "A catalog tag for a breadth requirement. {value} is quoted from the Guide in English, such as 'Humanities'.",
  },
  level: /*i18n*/ {
    id: "courseTags.level",
    message: "Level: {value}",
    comment:
      "A catalog tag for a course's level. {value} is quoted from the Guide in English: Elementary, Intermediate or Advanced.",
  },
  genEd: /*i18n*/ {
    id: "courseTags.genEd",
    message: "Gen Ed: {value}",
    comment:
      "A catalog tag for a general education area. {value} is quoted from the Guide in English, such as 'Humanities & Arts'.",
  },
  lsCredit: /*i18n*/ {
    id: "courseTags.lsCreditPlain",
    message:
      "Counts as liberal arts and science credit in L&S (Letters & Science)",
    comment:
      "A catalog tag, from the Guide's 'L&S Credit' line: the course counts as Liberal Arts and Science credit toward degrees in the College of Letters & Science (L&S). Spell out the college's name; first-year students don't know the abbreviation.",
  },
  someSections: /*i18n*/ {
    id: "courseTags.someSections",
    message: "{tag} (some sections)",
    comment:
      "A catalog tag that holds for some sections of the course only, such as 'Honors Optional (%) (some sections)'.",
  },
  catalogSource: /*i18n*/ {
    id: "courseTags.catalogSource",
    message: "{year} Guide, page {page}",
    comment:
      "Source link under a course's catalog tags, opening the Guide's PDF at the page that prints them, such as '2026–27 Guide, page 3100'. {year} is an academic year; {page} a page number.",
  },
  catalogSourceNoPage: /*i18n*/ {
    id: "courseTags.catalogSourceNoPage",
    message: "{year} Guide",
    comment:
      "Source link under a course's catalog tags when the page is unknown, opening the Guide's PDF. {year} is an academic year such as 2026–27.",
  },
  disclaimer: /*i18n*/ {
    id: "courseTags.disclaimer",
    message:
      "Not official, and may be wrong or out of date. Check the official <0>Guide</0> and your <1>Degree Audit (DARS)</1>.",
    comment:
      "Shown once under a course's catalog tags. <0> links to the course in UW's official course catalog, the Guide; <1> to the Registrar's page on the Degree Audit Reporting System (DARS).",
  },
};
