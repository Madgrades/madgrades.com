// Copy on a major's page, for a first-year student reading it on a phone.
export const majorPageMessages = {
  pageTitle: /*i18n*/ {
    id: "majorPage.pageTitle",
    message: "{major}: requirements",
    comment:
      "Browser tab title of a major's page; {major} is like 'Computer Sciences, BS'",
  },
  description: /*i18n*/ {
    id: "majorPage.description",
    message:
      "The courses UW-Madison's catalog lists for {major}, with grades for each one.",
    comment: "Search engine description of a major's page",
  },
  subtitle: /*i18n*/ {
    id: "majorPage.subtitle",
    message: "From UW-Madison's {year} course catalog (the Guide)",
    comment: "Line under a major's name; {year} is like '2026-27'",
  },
  noticeLead: /*i18n*/ {
    id: "majorPage.noticeLead",
    message: "Not official and may be wrong.",
    comment: "Bold first sentence of the warning on a major's page",
  },
  noticeBody: /*i18n*/ {
    id: "majorPage.noticeBody",
    message:
      "Check the <0>course catalog</0> and your <1>Degree Audit (DARS)</1>, and ask your <2>academic advisor</2>.",
    comment:
      "Warning on a major's page, after 'Not official and may be wrong.'; <0> links to the catalog's (the Guide's) page for the major, <1> to the Registrar's DARS page, <2> to UW's find-an-advisor page",
  },
  glanceHeading: /*i18n*/ {
    id: "majorPage.glanceHeading",
    message: "Courses at a glance",
    comment:
      "Heading of the short list at the top of a major's page, one line per list of courses the catalog prints, each linking to its courses below; the major asks for more than courses, so not 'requirements'",
  },
  overviewLine: /*i18n*/ {
    id: "majorPage.overviewLine",
    message: "<0>{group}</0>: {rule}",
    comment:
      "One line of the overview; <0> links {group}, a requirement's name like 'Foundational math', to its courses; {rule} is like '1 of 5 courses'",
  },
  summaryAll: /*i18n*/ {
    id: "majorPage.summaryAll",
    message: "All {count} courses",
    comment:
      "Overview rule for a requirement that needs every one of its courses",
  },
  summaryAllLines: /*i18n*/ {
    id: "majorPage.summaryAllLines",
    message:
      "{count, plural, =2 {Both parts, some with a choice of course} other {All # parts, some with a choice of course}}",
    comment:
      "Overview rule for a requirement whose every part is needed, where some parts let you choose a course",
  },
  summaryPick: /*i18n*/ {
    id: "majorPage.summaryPick",
    message: "{count} of {total, plural, one {# course} other {# courses}}",
    comment:
      "Overview rule for a requirement where you choose some courses, like '1 of 5 courses'",
  },
  summaryPickOptions: /*i18n*/ {
    id: "majorPage.summaryPickOptions",
    message: "{count} of {total, plural, one {# option} other {# options}}",
    comment:
      "Overview rule for a requirement where you choose some options, some of them pairs of courses taken together",
  },
  summaryCredits: /*i18n*/ {
    id: "majorPage.summaryCredits",
    message:
      "{count} credits from {total, plural, one {# course} other {# courses}}",
    comment:
      "Overview rule for a requirement asking for credits from a list, like '12 credits from 60 courses'",
  },
  summaryCreditsOptions: /*i18n*/ {
    id: "majorPage.summaryCreditsOptions",
    message:
      "{count} credits from {total, plural, one {# option} other {# options}}",
    comment:
      "As majorPage.summaryCredits, when some of the options are one course or another, or courses taken together",
  },
  summaryCreditsListed: /*i18n*/ {
    id: "majorPage.summaryCreditsListed",
    message: "{count} credits from the courses listed",
    comment:
      "Overview rule for a requirement asking for credits from a list that includes ranges like 'any COMP SCI course 400 to 679'",
  },
  summaryNames: /*i18n*/ {
    id: "majorPage.summaryNames",
    message: "the catalog lists {courses}",
    comment:
      "Overview line for a list whose rule the data doesn't give; {courses} is like 'CHEM 343, CHEM 344, and CHEM 345'",
  },
  summaryCounts: /*i18n*/ {
    id: "majorPage.summaryCounts",
    message:
      "the catalog lists {pairs, select, yes {{count, plural, one {# option} other {# options}}} other {{count, plural, one {# course} other {# courses}}}}",
    comment: "Overview line for a long list whose rule the data doesn't give",
  },
  summarySeeText: /*i18n*/ {
    id: "majorPage.summarySeeText",
    message: "see the full text below",
    comment:
      "Overview line, a link to the catalog's own text further down the same page, for a requirement worded too long to repeat here",
  },
  summaryOneOf: /*i18n*/ {
    id: "majorPage.summaryOneOf",
    message:
      "any one of {pairs, select, yes {{count, plural, one {# option} other {# options}}} other {{count, plural, one {# course} other {# courses}}}}",
    comment:
      "Overview line for a single row that is any one of several courses, when the data doesn't say whether the row is required; {pairs} is yes when some are courses taken together",
  },
  summaryPickOption: /*i18n*/ {
    id: "majorPage.summaryPickOption",
    message: "one option",
    comment:
      "Overview rule where the catalog asks for one of several options, each its own list below",
  },
  summaryMoreBelow: /*i18n*/ {
    id: "majorPage.summaryMoreBelow",
    message: "more below",
    comment:
      "End of an overview line that shows only some of the catalog's statements in a row; the rest, which may be requirements, limits or alternatives, are further down the same page",
  },
  summaryLimits: /*i18n*/ {
    id: "majorPage.summaryLimits",
    message:
      "{shown, select, gpa {grade rules} other {grade and residence rules}}",
    comment:
      "Overview line, a link to the catalog's rules on the GPA a major asks for and, unless {shown} is gpa, how many credits must be taken at UW-Madison ('residence')",
  },
  alsoNeeded: /*i18n*/ {
    id: "majorPage.alsoNeeded",
    message: "{count, plural, one {Also needed} other {Also needed}}",
    comment:
      "Heading over {count} courses the catalog prints, with no heading, after a choice such as 'Design: pick one'; they are needed besides that choice",
  },
  coursesHeading: /*i18n*/ {
    id: "majorPage.coursesHeading",
    message: "Courses the catalog lists",
    comment:
      "Heading over every list of courses the catalog prints for a major; not all the major asks for, which majorPage.notShown says under it",
  },
  ruleAll: /*i18n*/ {
    id: "majorPage.ruleAll",
    message:
      "{count, plural, one {Take this course} other {Take all of these}}",
    comment: "Says a requirement group needs every course in it",
  },
  ruleCourses: /*i18n*/ {
    id: "majorPage.ruleCourses",
    message: "{count, plural, one {Pick one} other {Pick #}}",
    comment: "Says how many of a requirement group's courses are needed",
  },
  ruleCredits: /*i18n*/ {
    id: "majorPage.ruleCredits",
    message: "Take at least {count} credits from these",
    comment:
      "Says a requirement group needs this many credits from its courses",
  },
  notShown: /*i18n*/ {
    id: "majorPage.notShown",
    message:
      "{shown, select, both {This list may leave out whole requirements of the major, and admission, general education, and school or college requirements: see <0>the catalog</0>.} gpa {This list may leave out whole requirements of the major, and admission, residence, general education, and school or college requirements: see <0>the catalog</0>.} other {This list may leave out whole requirements of the major, and admission, GPA, residence, general education, and school or college requirements: see <0>the catalog</0>.}}",
    comment:
      "Under 'Courses the catalog lists' on every major's page: what the page may not show; {shown} is both when the page shows the major's GPA and residence rules, gpa when only its GPA rules; 'residence' is how many credits must be taken at UW-Madison; <0> links to the catalog's page for the major",
  },
  ruleUnstated: /*i18n*/ {
    id: "majorPage.ruleUnstated",
    message: "Check the catalog for how many",
    comment: "Under a list of courses whose rule we don't have",
  },
  ruleUnstatedLists: /*i18n*/ {
    id: "majorPage.ruleUnstatedLists",
    message: "Check the catalog for how many from each list",
    comment:
      "Over several lists of courses under one heading, when we don't have the rule of any",
  },
  optionCount: /*i18n*/ {
    id: "majorPage.optionCount",
    message: "{count, plural, one {# option} other {# options}} to choose from",
    comment:
      "Over lists the catalog calls 'Option 1', 'Option 2' and so on, when it isn't known how many to pick",
  },
  credits: /*i18n*/ {
    id: "majorPage.credits",
    message:
      "{same, select, yes {{min, plural, one {# credit} other {# credits}}} other {{min} to {max} credits}}",
    comment:
      "The credits the catalog prints beside a requirement, like '4 credits' or '10 to 13 credits'",
  },
  pathName: /*i18n*/ {
    id: "majorPage.pathName",
    message: "{name} (may be one of several to choose from)",
    comment:
      "Overview heading over one focus area, emphasis or track, like 'Fusion Plasma Focus Area'",
  },
  pathNote: /*i18n*/ {
    id: "majorPage.pathNote",
    message:
      "This may be one of several paths to choose from. Check <0>the catalog</0>.",
    comment:
      "Under a section heading that names a focus area, emphasis or track; <0> links to the catalog's page for the major",
  },
  oneOfThese: /*i18n*/ {
    id: "majorPage.oneOfThese",
    message: "One of these",
    comment:
      "Small label over a box of courses where any one meets the line, as on the requisites page",
  },
  allOfThese: /*i18n*/ {
    id: "majorPage.allOfThese",
    message: "All of these",
    comment:
      "Small label over a box of courses taken together, such as MATH 211 and MATH 213",
  },
  ruleAllLines: /*i18n*/ {
    id: "majorPage.ruleAllLines",
    message: "{count, plural, =2 {Take both} other {Take all #}}",
    comment:
      "Says every line of a requirement group is needed, when some lines are a choice shown as a 'One of these' box",
  },
  range: /*i18n*/ {
    id: "majorPage.range",
    message: "Any {subject} course numbered {first} to {last}",
    comment:
      "A range of courses a requirement allows, like 'Any COMP SCI course numbered 400 to 679'",
  },
  rangeAbove: /*i18n*/ {
    id: "majorPage.rangeAbove",
    message: "Any {subject} course numbered {first} or above",
    comment: "A range of courses with no upper end a requirement allows",
  },
  notOnMadgrades: /*i18n*/ {
    id: "majorPage.notOnMadgrades",
    message: "No grades on Madgrades",
    comment: "On a course a requirement names that has no grade reports",
  },
  numberReused: /*i18n*/ {
    id: "majorPage.numberReused",
    message: "No grades under this title",
    comment:
      "On a course a requirement names whose number belonged to a course with another title before; Madgrades has grades only for that one",
  },
  showAll: /*i18n*/ {
    id: "majorPage.showAll",
    message: "Show all {count}",
    comment:
      "Opens the rest of a requirement's choices; the 3 most taken show first, and {count} is how many there are in all",
  },
  showCourses: /*i18n*/ {
    id: "majorPage.showCourses",
    message:
      "{count, plural, one {Show # listed course} other {Show # listed courses}}",
    comment:
      "Opens the courses of a requirement group whose rule we don't have; they start folded",
  },
  showOptions: /*i18n*/ {
    id: "majorPage.showOptions",
    message:
      "{count, plural, one {Show # listed option} other {Show # listed options}}",
    comment:
      "As majorPage.showCourses, when some of the options are courses taken together",
  },
  samplePlan: /*i18n*/ {
    id: "majorPage.samplePlan",
    message:
      "For a sample plan by semester, look for “Four-Year Plan” in <0>this major's part of the catalog</0>.",
    comment:
      "Under the overview; 'Four-Year Plan' is a heading in the catalog's English PDF, so keep it in English; <0> links to the PDF at the major's first page",
  },
  optionsOnly: /*i18n*/ {
    id: "majorPage.optionsOnly",
    message: "This major's requirements are listed under its options.",
    comment:
      "Shown in place of a major's requirements when the catalog lists them only under its named options, which the page links above",
  },
  noRequirements: /*i18n*/ {
    id: "majorPage.noRequirements",
    message:
      "We don't have this major's requirements yet. <0>See them in the catalog.</0>",
    comment:
      "Shown in place of the required courses when none could be read; the tag links to the major's page in the Guide",
  },
};
