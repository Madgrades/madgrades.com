export const courseTagsMessages = {
  rank: /*i18n*/ {
    id: "courseTags.rankFallSpring",
    message:
      "{tied, select, yes {Tied for <0>#{rank}</0> at UW by fall and spring enrollment in {year}} other {<0>#{rank}</0> at UW by fall and spring enrollment in {year}}}",
    comment:
      "The 'Size' row's value in a course's details, for UW's 100 largest courses, such as '#2 at UW by fall and spring enrollment in 2025–26', or 'Tied for #30 at UW by fall and spring enrollment in 2025–26' when another course has the same enrollment and so the same rank. <0>…</0> wraps the rank, which is shown in bold. {year} is an academic year such as 2025–26.",
  },
  rankCounted: /*i18n*/ {
    id: "courseTags.rankCounted",
    message:
      "Fall plus spring enrollment on the 10th day of classes, from UW's Data, Academic Planning and Institutional Research office. Summer isn't counted, and a student who takes the course both terms counts twice.",
    comment:
      "Note under a course's enrollment rank saying what the rank counts: students enrolled in fall and in spring added together, as counted on the 10th day of classes by UW–Madison's office of Data, Academic Planning & Institutional Research (DAPIR).",
  },
  savedCopy: /*i18n*/ {
    id: "courseTags.savedCopy",
    message: "Archived copy (PDF)",
    comment:
      "Source link to Madgrades' archived copy of the Guide's PDF, beside the link to the original.",
  },
  rankDocument: /*i18n*/ {
    id: "courseTags.rankDocument",
    message: "UW enrollment report, {year}",
    comment:
      "Source link under a course's enrollment rank, to Madgrades' copy of the university's published list of its 100 largest courses (from UW–Madison's office of Data, Academic Planning & Institutional Research). {year} is an academic year such as 2025–26.",
  },
  rankSourceLink: /*i18n*/ {
    id: "courseTags.rankSourceLink",
    message: "Rank: UW enrollment report, {year}",
    comment:
      "The same source link as 'UW enrollment report, {year}', when it shares a source line with the Guide's links: 'Rank' says it is the source of the enrollment rank shown above. {year} is an academic year such as 2025–26.",
  },
  sectionTitle: /*i18n*/ {
    id: "courseTags.sectionTitle",
    message: "Course details",
    comment:
      "Heading of a section under a course's grade chart that lists facts about the course: its size rank at UW and what UW's course catalog (the Guide) says it counts toward.",
  },
  sizeLabel: /*i18n*/ {
    id: "courseTags.sizeLabel",
    message: "Size",
    comment:
      "Label of a row in the 'Course details' section; its value is the course's enrollment rank at UW, such as '#4 at UW by fall and spring enrollment in 2025–26'.",
  },
  someSections: /*i18n*/ {
    id: "courseTags.someSections",
    message: "{tag} (some sections)",
    comment:
      "A course designation that holds for some sections of the course only, such as 'Honors Optional (%) (some sections)'. {tag} is the row's value.",
  },
  catalogSource: /*i18n*/ {
    id: "courseTags.catalogSourceFrom",
    message: "From UW's {year} course catalog, page {page}",
    comment:
      "Source link under a course's details, opening UW's course catalog (the Guide) PDF at the page that prints the course's designations, such as 'From UW's 2026–27 course catalog, page 3100'. {year} is an academic year; {page} a page number.",
  },
  catalogSourceNoPage: /*i18n*/ {
    id: "courseTags.catalogSourceFromNoPage",
    message: "From UW's {year} course catalog",
    comment:
      "Source link under a course's details when the page is unknown, opening UW's course catalog (the Guide) PDF. {year} is an academic year such as 2026–27.",
  },
  glossSource: /*i18n*/ {
    id: "courseTags.glossSource",
    message:
      "Meanings: from UW's {year} course catalog, pages {first} to {last}",
    comment:
      "Source link under a course's details for the short notes under each row, opening Madgrades' archived copy of UW's course catalog (the Guide) PDF at the pages that define its course designations, such as 'Meanings: from UW's 2026–27 course catalog, pages 4 to 6'. {year} is an academic year; {first} and {last} are page numbers.",
  },
  disclaimer: /*i18n*/ {
    id: "courseTags.disclaimer",
    message:
      "Not official, and may be wrong or out of date. Check UW-Madison's official <0>course catalog (the Guide)</0> and your <1>Degree Audit (DARS)</1>.",
    comment:
      "Shown once under a course's catalog tags. <0> links to the course in UW's official course catalog, the Guide; <1> to the Registrar's page on the Degree Audit Reporting System (DARS).",
  },
};
