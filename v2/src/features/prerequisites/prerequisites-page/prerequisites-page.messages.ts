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
      "The requisites of {code} ({title}) at UW-Madison and the courses that list it as a requisite, from UW-Madison's {year} course catalog, with grades for each course.",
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
      "Last step of the breadcrumb 'Courses / COMP SCI 540 / Requisites' at the top of a course's requisites page",
  },
  requiredForTab: /*i18n*/ {
    id: "requisites.requiredForTab",
    message: "Required for ({count})",
    comment:
      "Link on phones from a course's requisites down to the courses that list it as a requisite, with how many",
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
    comment: "Above several boxes of requisites, each of which is needed",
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
    id: "requisites.checkHintCredit",
    message:
      "Check what you've taken, are taking now, or have AP or transfer credit for",
    comment:
      "Muted line above the first checkbox of a course's requisites: what to check there",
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
  showFewer: /*i18n*/ {
    id: "prerequisites.showFewer",
    message: "Show fewer",
    comment:
      "In place of 'Show 4 more' or 'Show all 12' while the list is open",
  },
  youConfirm: /*i18n*/ {
    id: "requisites.cannotCheck",
    message: "We can't check this for you",
    comment:
      "Line on a card for a condition Madgrades can't check, such as class standing",
  },
  applies: /*i18n*/ {
    id: "requisites.applies",
    message: "Applies to me",
    comment:
      "Chip on a checked standing, program or other condition that isn't a course",
  },
  planned: /*i18n*/ {
    id: "requisites.planned",
    message: "Planned",
    comment:
      "Chip on a checked course that must be taken in the same semester as the page's course",
  },
  checkWith: /*i18n*/ {
    id: "requisites.checkWith",
    message: "I'll take {name} in the same semester",
    comment:
      "Screen reader name of the checkbox on a course that must be taken in the same semester",
  },
  sameSemester: /*i18n*/ {
    id: "requisites.sameSemester",
    message: "Take it in the same semester",
    comment:
      "Note on a course the catalog wants taken at the same time as the page's course, not before",
  },
  metRestricted: /*i18n*/ {
    id: "requisites.metRestricted",
    message: "Also read the note above: some students can't take this course.",
    comment:
      "After 'Based on what you checked, you've met the requisites.' when the catalog keeps some students out",
  },
  standingKeptOut: /*i18n*/ {
    id: "requisites.standingKeptOut",
    message:
      "You checked a standing this course may not be open to. See the note above.",
    comment:
      "The result when the student checked a class standing, such as graduate/professional, and the catalog's note above says 'Not open to graduate/professional students'",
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
  stillNeededCount: /*i18n*/ {
    id: "requisites.stillNeededCount",
    message:
      "{count, plural, one {You still need # more.} other {You still need # more.}}",
    comment:
      "The checklist's answer after a check, counting the courses or conditions still needed, which boxes below it name",
  },
  otherWays: /*i18n*/ {
    id: "prerequisites.otherWays",
    message: "Or instead:",
    comment:
      "Before the other ways to meet a requirement than the one followed, such as a class standing",
  },
  partWays: /*i18n*/ {
    id: "requisites.partWays",
    message: "Some of these have other options in the list above.",
    comment:
      "Under the groups a student still needs, when another way through one of them exists, such as one course in place of two",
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
  stillNeededEachCount: /*i18n*/ {
    id: "requisites.stillNeededEachCount",
    message:
      "{count, plural, one {You still need # more.} other {You still need # more, one from each group.}}",
    comment:
      "As 'You still need 2 more.', when some of what's needed is a group of options, any one of which counts",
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
  laterAlso: /*i18n*/ {
    id: "requisites.laterAlso",
    message: "Also requires {needs}",
    comment:
      "On a course in the 'Required for' list: what it requires besides this page's course; {needs} is such as 'CHEM 344 and one of MATH 211, 221, or 217'",
  },
  laterAlsoInstead: /*i18n*/ {
    id: "requisites.laterAlsoInstead",
    message: "Also requires {needs}. Or instead: {ways}.",
    comment:
      "As 'Also requires {needs}', then the other ways, each enough by itself; {ways} is such as 'FINANCE 700 or ECON 703'",
  },
  laterAlsoOtherWays: /*i18n*/ {
    id: "requisites.laterAlsoOtherWays",
    message: "Also requires {needs}. There are other ways too.",
    comment:
      "As 'Also requires {needs}', when the other ways are too many to name",
  },
  laterPartly: /*i18n*/ {
    id: "requisites.laterPartly",
    message: "Partly met",
    comment:
      "On a course in the 'Required for' list when some of its other requisites are checked, before a dot and 'Also requires {needs}'",
  },
  laterWords: /*i18n*/ {
    id: "requisites.laterWords",
    message: "Its requisites:",
    comment:
      "On a course in the 'Required for' list, before the catalog's exact words, which stay in English",
  },
  laterNoWords: /*i18n*/ {
    id: "requisites.laterNoWords",
    message: "See its page for its requisites",
    comment:
      "On a course in the 'Required for' list when we couldn't read its requisites and have no words to show",
  },
  laterOption: /*i18n*/ {
    id: "requisites.laterOption",
    message: "{code} is one option",
    comment:
      "On a course in the 'Required for' list that also accepts something else in place of this page's course",
  },
  laterNotForAll: /*i18n*/ {
    id: "requisites.laterNotForAll",
    message: "Some standings or programs don't need {code}",
    comment:
      "On a course in the 'Required for' list that needs this page's course, except from students with a standing or in a program its requisites name",
  },
  laterMaySameTime: /*i18n*/ {
    id: "requisites.laterSameTimeOk",
    message: "Can be taken at the same time",
    comment:
      "On a course in the 'Required for' list that may be taken in the same semester as this page's course",
  },
  laterMustSameTime: /*i18n*/ {
    id: "requisites.laterSameTimeMust",
    message: "Take at the same time as {code}",
    comment:
      "On a course in the 'Required for' list that must be taken in the same semester as this page's course",
  },
  laterOptionSameTime: /*i18n*/ {
    id: "requisites.laterOptionSameTime",
    message: "{code} is one option, if taken at the same time",
    comment:
      "On a course in the 'Required for' list that accepts this page's course only in the same semester, or something else instead",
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
  unclear: /*i18n*/ {
    id: "requisites.unclearAbove",
    message:
      "We couldn't fully read these requisites, so we can't check them for you. Go by the catalog's exact words above.",
  },
  none: /*i18n*/ {
    id: "requisites.noneInGuide",
    message: "The catalog lists no requisites for this course.",
  },
  noneElse: /*i18n*/ {
    id: "requisites.noneElse",
    message: "The catalog lists nothing else for this course.",
    comment:
      "In place of the checklist when the catalog only says who can't take the course, which is shown above",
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
  standingOrHigher: /*i18n*/ {
    id: "requisites.standingOrHigher",
    message: "{levels} standing or higher",
    comment:
      "Class standing card for a minimum, such as 'Sophomore standing or higher': juniors, seniors and graduate students count too, so it must not read as 'a second-year student'",
  },
  standingOnly: /*i18n*/ {
    id: "requisites.standingOnly",
    message: "{levels} standing only",
    comment:
      "Class standing card that takes nobody else, such as 'Junior or senior standing only'",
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
  levelFirstYear: /*i18n*/ {
    id: "requisites.levelFirstYear",
    message: "first-year",
    comment: "A class standing inside '{levels} standing', in lower case",
  },
  levelFreshman: /*i18n*/ {
    id: "requisites.levelFreshman",
    message: "freshman",
  },
  levelSophomore: /*i18n*/ {
    id: "requisites.levelSophomore",
    message: "sophomore",
  },
  levelJunior: /*i18n*/ { id: "requisites.levelJunior", message: "junior" },
  levelSenior: /*i18n*/ { id: "requisites.levelSenior", message: "senior" },
  levelGraduate: /*i18n*/ {
    id: "requisites.levelGraduate",
    message: "graduate",
  },
  levelProfessional: /*i18n*/ {
    id: "requisites.levelProfessional",
    message: "professional",
  },
  levelGraduateProfessional: /*i18n*/ {
    id: "requisites.levelGraduateProfessional",
    message: "graduate/professional",
  },
  levelSpecial: /*i18n*/ {
    id: "requisites.levelSpecial",
    message: "special student",
    comment: "UW-Madison's name for students not seeking a degree",
  },
  programDeclaredIn: /*i18n*/ {
    id: "requisites.programDeclaredIn",
    message: "Declared in {names}",
    comment: "{names} are university program names, kept in English",
  },
  programDeclared: /*i18n*/ {
    id: "requisites.programDeclared",
    message: "Declared {names}",
    comment: "{names} are university program names, kept in English",
  },
  programMemberOf: /*i18n*/ {
    id: "requisites.programMemberOf",
    message: "Member of {names}",
    comment: "{names} are university program names, kept in English",
  },
  programClassifiedAs: /*i18n*/ {
    id: "requisites.programClassifiedAs",
    message: "Classified as {names}",
    comment: "{names} are university program names, kept in English",
  },
  consentInstructor: /*i18n*/ {
    id: "requisites.consentInstructor",
    message: "Consent of instructor",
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
