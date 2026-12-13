// Copy on a major's page, for a first-year student reading it on a phone.
export const majorPageMessages = {
  pageTitle: /*i18n*/ {
    id: "majorPage.pageTitle",
    message: "{major}: required courses",
    comment:
      "Browser tab title of a major's page; {major} is like 'Computer Sciences, BS'",
  },
  description: /*i18n*/ {
    id: "majorPage.description",
    message:
      "The courses you need for {major} at UW-Madison, with grades for each one and an order you could take them in.",
    comment: "Search engine description of a major's page",
  },
  subtitle: /*i18n*/ {
    id: "majorPage.subtitle",
    message: "{year} course catalog",
    comment:
      "Source line under a major's name when its page is unknown; {year} is like '2026–27'",
  },
  subtitlePage: /*i18n*/ {
    id: "majorPage.subtitlePage",
    message: "{year} course catalog, page {page}",
    comment:
      "Source line under a major's name; {year} is like '2026–27', {page} the catalog page it starts on",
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
      "Warning on a major's page, after 'Not official and may be wrong.'; <0> links to the catalog's (the Guide's) page for the major, <1> to the Registrar's DARS page, <2> to UW-Madison's find-an-advisor page",
  },
  overviewHeading: /*i18n*/ {
    id: "majorPage.overviewHeading",
    message: "What you need",
    comment:
      "Heading of the short list at the top of a major's page, one line per requirement, each linking to its courses below",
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
      "{count, plural, =2 {Both parts, with a choice of course} other {All # parts, some with a choice of course}}",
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
  summaryCreditsListed: /*i18n*/ {
    id: "majorPage.summaryCreditsListed",
    message: "{count} credits from the courses listed",
    comment:
      "Overview rule for a requirement asking for credits from a list that includes ranges like 'any COMP SCI course 400 to 679'",
  },
  summaryUnstated: /*i18n*/ {
    id: "majorPage.summaryUnstated",
    message:
      "{count, plural, one {# course, no number given} other {# courses, no number given}}",
    comment:
      "Overview line for a requirement where the catalog gives no number of courses or credits needed",
  },
  orderHeading: /*i18n*/ {
    id: "majorPage.orderHeading",
    message: "One order you could follow",
    comment:
      "Heading of the section that lays a major's courses out semester by semester",
  },
  orderScope: /*i18n*/ {
    id: "majorPage.orderScope",
    message:
      "This shows only this major's courses. Each comes after the other major courses it needs first, but not after courses from outside the major. Your degree also has general education and other requirements. Your <0>Degree Audit (DARS)</0> lists them all.",
    comment:
      "Line above the semester-by-semester order on a major's page; <0> links to the Registrar's DARS page",
  },
  term: /*i18n*/ {
    id: "majorPage.term",
    message: "Year {year} {season, select, fall {Fall} other {Spring}}",
    comment:
      "Label of one semester in the order on a major's page, like 'Year 1 Fall'",
  },
  slotChoice: /*i18n*/ {
    id: "majorPage.slotChoice",
    message: "{group}: {count, plural, one {one} other {#}} of {options}",
    comment:
      "Places in one semester of the order for courses you choose; {count} is how many, {group} is the requirement's name, {options} like 'MATH 320, 340, or 341'",
  },
  slotChoiceMore: /*i18n*/ {
    id: "majorPage.slotChoiceMore",
    message:
      "{group}: {count, plural, one {one} other {#}} of {first}, {second}, or {rest, plural, one {# other} other {# others}}",
    comment:
      "Places in one semester of the order for courses you choose from a long list; {count} is how many; {first} and {second} are the two most taken, like 'MATH 320' and '340'",
  },
  slotChoiceOptions: /*i18n*/ {
    id: "majorPage.slotChoiceOptions",
    message: "{group}: {count, plural, one {one} other {#}} of {total} options",
    comment:
      "Places in one semester of the order for a choice where some options are pairs of courses taken together; {count} is how many, {total} the options",
  },
  slotElective: /*i18n*/ {
    id: "majorPage.slotElective",
    message:
      "{count, plural, one {Elective} other {# electives}} ({credits, plural, one {# credit} other {# credits}}{count, plural, one {} other { each}}) from {group}",
    comment:
      "Places in one semester of the order for electives, like 'Elective (3 credits) from Electives' or '2 electives (3 credits each) from Electives'",
  },
  requirementsHeading: /*i18n*/ {
    id: "majorPage.requirementsHeading",
    message: "Required courses",
    comment: "Heading of the list of a major's requirements",
  },
  ruleAll: /*i18n*/ {
    id: "majorPage.ruleAll",
    message: "Take all of these",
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
  ruleUnstated: /*i18n*/ {
    id: "majorPage.ruleUnstated",
    message:
      "We couldn't find a number for this list in the catalog, so we don't count it as required or put it in the order. Check the <0>course catalog</0> for what you need.",
    comment:
      "Shown once on a requirement group when the catalog gives no number of courses or credits needed; its courses start folded. <0> links to the catalog's page for the major",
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
  showAll: /*i18n*/ {
    id: "majorPage.showAll",
    message: "Show all {count}",
    comment:
      "Opens the rest of a requirement's choices; the 3 most taken show first, and {count} is how many there are in all",
  },
  showCourses: /*i18n*/ {
    id: "majorPage.showCourses",
    message: "{count, plural, one {Show # course} other {Show # courses}}",
    comment:
      "Opens the courses of a requirement group whose rule we couldn't read; they start folded",
  },
  allMajors: /*i18n*/ {
    id: "majorPage.allMajors",
    message: "All majors",
    comment: "Link from a major's page to the list of majors",
  },
  noRequirements: /*i18n*/ {
    id: "majorPage.noRequirements",
    message:
      "We couldn't read this major's requirements. <0>See them in the catalog.</0>",
    comment:
      "Shown in place of the required courses when none could be read; the tag links to the major's page in the Guide",
  },
};
