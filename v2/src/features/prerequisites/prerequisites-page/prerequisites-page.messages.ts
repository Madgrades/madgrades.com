export const prerequisitesPageMessages = {
  title: /*i18n*/ {
    id: "requisites.pageTitle",
    message: "{code} Requisites: {title}",
    comment:
      "Browser tab title of a course's requisites page; {code} such as COMP SCI 400, {title} its name. 'Requisites' is the Guide's own label",
  },
  description: /*i18n*/ {
    id: "requisites.pageDescription",
    message:
      "The requisites of {code} ({title}) at UW-Madison and the courses that list it as a requisite, from UW's {year} course catalog, with grades for each course.",
    comment: "Search result description of a course's requisites page",
  },
  heading: /*i18n*/ {
    id: "requisites.heading",
    message: "Requisites for {code}",
    comment:
      "Main heading of a course's requisites page, such as 'Requisites for COMP SCI 540'",
  },
  crumb: /*i18n*/ {
    id: "requisites.crumb",
    message: "Requisites",
    comment:
      "Last step of the breadcrumb 'COMP SCI 540 > Requisites' at the top of a course's requisites page",
  },
  back: /*i18n*/ {
    id: "requisites.backTo",
    message: "Back to {code}",
    comment: "Accessible name of the breadcrumb's link back to the course page",
  },
  requiredForTab: /*i18n*/ {
    id: "requisites.requiredForTab",
    message: "Required for ({count})",
    comment:
      "Other side of the switch: the courses that list this course as a requisite, with how many",
  },
  requisitesHeading: /*i18n*/ {
    id: "requisites.sectionHeading",
    message: "Requisites",
    comment: "Heading of the list of a course's requisites",
  },
  oneOfThese: /*i18n*/ {
    id: "requisites.oneOfThese",
    message: "One of these",
    comment: "Label of a box of requisite options, any one of which counts",
  },
  allOfThese: /*i18n*/ {
    id: "requisites.allOfThese",
    message: "All of these",
    comment: "Label of a box of requisites that are all needed",
  },
  checkCourse: /*i18n*/ {
    id: "requisites.checkCourse",
    message: "I've taken {name}",
    comment:
      "Screen reader name of the checkbox on a course row of a requisites page, such as 'I've taken COMP SCI 300'",
  },
  checkCondition: /*i18n*/ {
    id: "requisites.checkCondition",
    message: "This applies to me: {name}",
    comment:
      "Screen reader name of the checkbox on a row for a standing, program or other condition, such as 'This applies to me: Graduate/professional standing'",
  },
  needAll: /*i18n*/ {
    id: "requisites.needAll",
    message: "You need all of these:",
    comment: "Above numbered boxes of requisites, each of which is needed",
  },
  exclusionGloss: /*i18n*/ {
    id: "requisites.exclusionGloss",
    message:
      "If you already have credit for {courses}, you can't also take this course for credit. They usually cover similar material.",
    comment:
      "Plain words under the Guide's 'Not open to students with credit for' line",
  },
  subjectCount: /*i18n*/ {
    id: "requisites.subjectCount",
    message: "{subject} ({count})",
    comment:
      "Heading of a subject's courses that list this course as a requisite, such as 'COMP SCI (12)'",
  },
  moreSubjects: /*i18n*/ {
    id: "requisites.moreSubjects",
    message:
      "{count, plural, one {Show # more subject} other {Show # more subjects}}",
  },
  notice: /*i18n*/ {
    id: "prerequisites.noticeShort",
    message:
      "Not official. Check UW-Madison's <0>course catalog (the Guide)</0> and your <1>Degree Audit (DARS)</1> before you enroll.",
    comment:
      "One short warning line at the top of prerequisites pages: links to the Guide at the course's page and the Degree Audit",
  },
  advisor: /*i18n*/ {
    id: "prerequisites.advisor",
    message: "Not sure? Ask your <0>academic advisor</0>.",
    comment:
      "Footer line of prerequisites pages, before the line saying Madgrades isn't part of UW-Madison; links to UW's find an advisor page",
  },
  resultNotice: /*i18n*/ {
    id: "requisites.resultNotice",
    message:
      "This only counts the courses you checked here. Your <0>Degree Audit (DARS)</0> has your real record.",
    comment:
      "One line under the live result of the prerequisites checklist; links to the Degree Audit",
  },
  checkHint: /*i18n*/ {
    id: "requisites.checkHint",
    message: "Check what you've taken to see what's left",
    comment: "One line above the first checkbox of a course's requisites",
  },
  done: /*i18n*/ {
    id: "prerequisites.done",
    message: "Done",
    comment: "Chip on a group the student's marked courses meet",
  },
  taken: /*i18n*/ {
    id: "prerequisites.taken",
    message: "Taken",
    comment: "Chip on a course card the student marked as taken",
  },
  or: /*i18n*/ {
    id: "prerequisites.or",
    message: "or",
    comment: "Small connector between alternative routes",
  },
  showMore: /*i18n*/ {
    id: "prerequisites.showMore",
    message: "Show {count} more",
  },
  youConfirm: /*i18n*/ {
    id: "requisites.checkYourself",
    message: "Check this yourself",
    comment:
      "Line on a card for a condition Madgrades can't check, such as class standing",
  },
  sameTimeOk: /*i18n*/ {
    id: "requisites.sameTimeOk",
    message: "Or take it at the same time",
    comment: "Note on a course that may be taken in the same semester",
  },
  minGrade: /*i18n*/ {
    id: "prerequisites.minGrade",
    message: "Grade of {grade} or better",
    comment: "Note on a course the requirement needs a minimum grade in",
  },
  met: /*i18n*/ {
    id: "requisites.metChecked",
    message: "Based on what you checked, you've met the requisites.",
  },
  stillNeededOne: /*i18n*/ {
    id: "requisites.stillNeed",
    message: "You still need",
    comment:
      "Above the one boxed group still needed; the box's own label says how many of it",
  },
  otherWays: /*i18n*/ {
    id: "prerequisites.otherWays",
    message: "Or instead:",
    comment:
      "Before the other ways to meet a requirement than the one followed, such as a class standing",
  },
  otherCourses: /*i18n*/ {
    id: "prerequisites.otherCourses",
    message: "another set of courses",
    comment:
      "One of the other ways to meet a requirement, when it's a set of courses",
  },
  barsLabel: /*i18n*/ {
    id: "prerequisites.barsLabel",
    message:
      "{code} grades, {count, plural, one {# A to F grade} other {# A to F grades}}: {shares}",
    comment:
      "Label of a course card's mini grade chart; {shares} lists each letter grade's share, such as 'A 40%, AB 20%, B 20%, BC 10%, C 5%, D 3%, F 2%'.",
  },
  barsLabelFew: /*i18n*/ {
    id: "prerequisites.barsLabelFew",
    message:
      "{code} grades: only {count, plural, one {# A to F grade} other {# A to F grades}}, too few to read much from: {shares}",
    comment:
      "As prerequisites.barsLabel, for a course with fewer than 30 A to F grades, whose chart is drawn faded.",
  },
  gradeRange: /*i18n*/ {
    id: "requisites.gradeRange",
    message: "Small grade charts include every term from {first} to {last}.",
    comment:
      "Line at the foot of a course's requisites page saying which terms the small grade charts cover, such as Fall 1996 to Spring 2026",
  },
  stillNeededEach: /*i18n*/ {
    id: "requisites.stillNeedEach",
    message: "You still need one from each group:",
    comment:
      "Above several boxed groups of courses; the student needs one course from every group",
  },
  neededSubject: /*i18n*/ {
    id: "prerequisites.neededSubject",
    message: "One of these {subject} courses",
    comment:
      "Label of a boxed group of still-needed courses of one subject; {subject} is its code, such as MATH",
  },
  neededCourses: /*i18n*/ {
    id: "prerequisites.neededCourses",
    message: "One of these courses",
    comment:
      "Label of a boxed group of still-needed courses of several subjects",
  },
  neededMixed: /*i18n*/ {
    id: "prerequisites.neededMixed",
    message: "One of these",
    comment:
      "Label of a boxed group of still-needed options mixing courses and conditions such as a class standing",
  },
  neededOnlyCourse: /*i18n*/ {
    id: "prerequisites.neededOnlyCourse",
    message: "This course",
    comment: "Label of a boxed group holding the one course still needed",
  },
  neededOnlyOther: /*i18n*/ {
    id: "prerequisites.neededOnlyOther",
    message: "This requirement",
    comment:
      "Label of a boxed group holding one still-needed condition, such as a class standing",
  },
  excluded: /*i18n*/ {
    id: "requisites.excludedWarning",
    message:
      "You checked {courses} as taken, so you can't also take this course for credit.",
    comment:
      "Warning on the 'Not open to students with credit for' block when the student marked one of those courses as taken",
  },
  excludedAbove: /*i18n*/ {
    id: "requisites.excludedAbove",
    message: "You checked a course that rules this one out.",
    comment:
      "In the result box, when the student checked a course that keeps them out of this one; a link to the full note above follows",
  },
  excludedAboveLink: /*i18n*/ {
    id: "requisites.excludedAboveLink",
    message: "See the note above.",
    comment:
      "Link after 'You checked a course that rules this one out.'; scrolls to the note that names the course and offers to uncheck it",
  },
  uncheckExcluded: /*i18n*/ {
    id: "requisites.uncheckExcluded",
    message: "Uncheck {course}",
    comment:
      "Button under the warning that a course the student checked as taken keeps them out of this one; unchecks that course everywhere on Madgrades. {course} is a code such as 'CHEM 109'",
  },
  uncheckedExcluded: /*i18n*/ {
    id: "requisites.uncheckedExcluded",
    message: "{course} is no longer checked as taken.",
    comment:
      "Announced to screen readers after the student taps 'Uncheck {course}' under the exclusions warning",
  },
  exclusionLine: /*i18n*/ {
    id: "requisites.exclusionLine",
    message: "Not open to students with credit for {courses}.",
    comment:
      "The Guide's own phrase for courses whose credit keeps a student out of this one; {courses} is a list such as 'ECON 410' or 'COMP SCI 367 or 368'",
  },
  exclusionsLabel: /*i18n*/ {
    id: "prerequisites.exclusionsLabel",
    message: "Not open to students with credit for",
    comment: "Label before a row of course codes",
  },
  laterHeading: /*i18n*/ {
    id: "requisites.requiredForHeading",
    message: "Courses that list {code} as a requisite",
    comment:
      "Heading of the list of courses whose requisites name this one; the Guide has no word for this direction, so it is said literally",
  },
  laterMetCount: /*i18n*/ {
    id: "requisites.laterMet",
    message:
      "{count, plural, one {With {code} and the courses you checked, you'd meet the requisites for # of these.} other {With {code} and the courses you checked, you'd meet the requisites for # of these.}}",
  },
  showAllLater: /*i18n*/ {
    id: "prerequisites.showAllLater",
    message: "Show all {count}",
  },
  required: /*i18n*/ {
    id: "prerequisites.required",
    message: "Required",
    comment:
      "Label of a requisites box holding one course or condition every student needs",
  },
  laterMetRow: /*i18n*/ {
    id: "requisites.laterMetRow",
    message: "You'd meet the requisites",
    comment:
      "On a course in the 'Required for' list, after a check mark: with this course and the ones checked, the student meets that course's requisites",
  },
  laterPartial: /*i18n*/ {
    id: "requisites.laterPartialCount",
    message:
      "{count, plural, one {Partly met · needs # more course} other {Partly met · needs # more courses}}",
    comment:
      "On a course in the 'Required for' list when some of its other requisites are checked; # counts the requirements left, each one course or a choice of courses",
  },
  laterAlso: /*i18n*/ {
    id: "requisites.laterAlso",
    message: "Also requires {needs}",
    comment:
      "On a course in the 'Required for' list: what it requires besides this page's course; {needs} is such as 'CHEM 344 and one of MATH 211, 221, or 217'",
  },
  laterNone: /*i18n*/ {
    id: "requisites.laterNone",
    message: "No other requisites",
    comment:
      "On a course in the 'Required for' list that requires nothing besides this page's course",
  },
  laterOneOf: /*i18n*/ {
    id: "requisites.laterOneOf",
    message: "one of {options}",
    comment:
      "Inside 'Also requires …': a choice, such as 'one of MATH 211, 221, or 217'",
  },
  laterAndMore: /*i18n*/ {
    id: "requisites.laterAndMoreBracket",
    message: "{count, plural, one {(and # more)} other {(and # more)}}",
    comment:
      "After a list of requisites when the rest aren't named, as in 'MATH 222 and one of CHEM 116, 327, or 329 (and 1 more)'",
  },
  laterSameTime: /*i18n*/ {
    id: "requisites.laterSameTimeOk",
    message: "Can be taken at the same time",
    comment:
      "Chip on a course in the 'Required for' list that may be taken in the same semester as this page's course",
  },
  unclear: /*i18n*/ {
    id: "requisites.unclear",
    message:
      "We couldn't fully read these requisites, so we can't check them for you. The catalog's exact words are below.",
  },
  none: /*i18n*/ {
    id: "requisites.noneInGuide",
    message: "The catalog lists no requisites for this course.",
  },
  citation: /*i18n*/ {
    id: "requisites.citation",
    message: "From UW's {year} course catalog, page {page}",
    comment:
      "Source link to the Guide's PDF at the page with this course, such as 'From UW's 2026-27 course catalog, page 834'",
  },
  citationNoPage: /*i18n*/ {
    id: "requisites.citationNoPage",
    message: "From UW's {year} course catalog",
    comment: "Source link to the Guide's PDF when its page is unknown",
  },
  savedCopy: /*i18n*/ {
    id: "prerequisites.savedCopy",
    message: "Archived copy (PDF)",
    comment: "Source link to Madgrades' archived copy of the Guide's PDF",
  },
  footer: /*i18n*/ {
    id: "requisites.footer",
    message:
      "Madgrades isn't part of UW-Madison. Your checks stay in this browser.",
  },
  kindStanding: /*i18n*/ {
    id: "prerequisites.kindStanding",
    message: "Standing",
    comment: "Small caps label on a class standing card",
  },
  kindProgram: /*i18n*/ {
    id: "prerequisites.kindProgram",
    message: "Program",
    comment: "Small caps label on a declared program card",
  },
  kindPlacement: /*i18n*/ {
    id: "prerequisites.kindPlacement",
    message: "Placement",
    comment: "Small caps label on a placement exam card",
  },
  kindGenEd: /*i18n*/ {
    id: "prerequisites.kindGenEd",
    message: "Gen ed",
    comment: "Small caps label on a general education requirement card",
  },
  kindConsent: /*i18n*/ {
    id: "prerequisites.kindConsent",
    message: "Consent",
    comment: "Small caps label on an instructor or department consent card",
  },
  kindCredits: /*i18n*/ {
    id: "prerequisites.kindCredits",
    message: "Credits",
    comment: "Small caps label on a credits card",
  },
  kindAudience: /*i18n*/ {
    id: "prerequisites.kindAudience",
    message: "Who can take it",
    comment: "Small caps label on a card limiting who may enroll",
  },
  standing: /*i18n*/ {
    id: "prerequisites.standing",
    message: "{levels} standing",
    comment:
      "Class standing card; {levels} such as Junior or Graduate/professional, in English from the Guide",
  },
  placement: /*i18n*/ {
    id: "prerequisites.placement",
    message: "Placement into {courses}",
  },
  genEd: /*i18n*/ {
    id: "prerequisites.genEd",
    message: "Completed {requirement}",
    comment:
      "General education card; {requirement} such as Quantitative Reasoning A",
  },
  consent: /*i18n*/ {
    id: "prerequisites.consent",
    message: "Consent of {of}",
    comment: "{of} such as instructor or department, in English from the Guide",
  },
  credits: /*i18n*/ {
    id: "prerequisites.credits",
    message:
      "{count, plural, one {# credit in {subject}} other {# credits in {subject}}}",
  },
  creditsAny: /*i18n*/ {
    id: "prerequisites.creditsAny",
    message: "{count, plural, one {# credit} other {# credits}}",
  },
  quantitativeA: /*i18n*/ {
    id: "prerequisites.quantitativeA",
    message: "Quantitative Reasoning A",
  },
  quantitativeB: /*i18n*/ {
    id: "prerequisites.quantitativeB",
    message: "Quantitative Reasoning B",
  },
  communicationA: /*i18n*/ {
    id: "prerequisites.communicationA",
    message: "Communication A",
  },
  communicationB: /*i18n*/ {
    id: "prerequisites.communicationB",
    message: "Communication B",
  },
};
