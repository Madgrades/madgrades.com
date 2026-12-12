export const prerequisitesPageMessages = {
  title: /*i18n*/ {
    id: "prerequisites.title",
    message: "{code} Prerequisites: {title}",
    comment:
      "Browser tab title of a course's prerequisites page; {code} such as COMP SCI 400, {title} its name",
  },
  description: /*i18n*/ {
    id: "prerequisites.description",
    message:
      "What {code} ({title}) needs first and what it leads to at UW-Madison, from the {year} Guide, with grades for each course.",
    comment: "Search result description of a course's prerequisites page",
  },
  heading: /*i18n*/ {
    id: "prerequisites.heading",
    message: "Prerequisites",
    comment: "Main heading of a course's prerequisites page",
  },
  grades: /*i18n*/ {
    id: "prerequisites.grades",
    message: "Grades",
    comment: "Button back to the course's grades page",
  },
  beforeCount: /*i18n*/ {
    id: "prerequisites.beforeCountListed",
    message:
      "{count, plural, one {course listed in its requirements} other {courses listed in its requirements}}",
    comment:
      "Label beside a big number: how many different course codes the course's prerequisite lists, counting every option, such as '18 courses listed in its requirements'",
  },
  laterCount: /*i18n*/ {
    id: "prerequisites.laterCount",
    message:
      "{count, plural, one {course it leads to} other {courses it leads to}}",
    comment:
      "Label beside a big number: how many courses list this one in their requirement",
  },
  notice: /*i18n*/ {
    id: "prerequisites.noticeShort",
    message:
      "Not official. Check the <0>Guide</0> and your <1>Degree Audit (DARS)</1> before you enroll.",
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
    id: "prerequisites.resultNotice",
    message:
      "Based only on what you tapped. Check your <0>Degree Audit (DARS)</0> before you enroll.",
    comment:
      "One line under the live result of the prerequisites checklist; links to the Degree Audit",
  },
  beforeIt: /*i18n*/ {
    id: "prerequisites.beforeIt",
    message: "Before it",
    comment: "Section heading: what a course needs first",
  },
  tapHint: /*i18n*/ {
    id: "prerequisites.tapHint",
    message: "Tap what you've taken",
  },
  clear: /*i18n*/ {
    id: "prerequisites.clear",
    message: "Clear",
    comment: "Button that removes every course the student marked as taken",
  },
  pickOne: /*i18n*/ {
    id: "prerequisites.pickOne",
    message: "Pick one",
    comment: "Chip on a group of courses where any one is enough",
  },
  pickWays: /*i18n*/ {
    id: "prerequisites.pickWays",
    message: "Pick one of these {count} ways",
    comment:
      "Chip on a box of alternative routes, each a group of courses; any one route is enough",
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
  and: /*i18n*/ {
    id: "prerequisites.and",
    message: "and",
    comment: "Small connector between groups that are all needed",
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
    id: "prerequisites.youConfirm",
    message: "You confirm this",
    comment:
      "Line on a card for a condition Madgrades can't check, such as class standing",
  },
  sameTimeOk: /*i18n*/ {
    id: "prerequisites.sameTimeOk",
    message: "Or at the same time",
    comment: "Note on a course that may be taken in the same semester",
  },
  minGrade: /*i18n*/ {
    id: "prerequisites.minGrade",
    message: "Grade of {grade} or better",
    comment: "Note on a course the requirement needs a minimum grade in",
  },
  prompt: /*i18n*/ {
    id: "prerequisites.prompt",
    message: "Tap the courses you've taken",
  },
  met: /*i18n*/ {
    id: "prerequisites.met",
    message: "Requirement met, based on what you checked",
  },
  stillNeededOne: /*i18n*/ {
    id: "prerequisites.stillNeededSingle",
    message: "Still needed",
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
    id: "prerequisites.gradeRange",
    message: "Grades: {first} to {last}",
    comment:
      "The terms the grade bars on the cards cover, such as Fall 1996 to Spring 2026",
  },
  stillNeededEach: /*i18n*/ {
    id: "prerequisites.stillNeededEachGroup",
    message: "Still needed: one from each group",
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
    id: "prerequisites.excluded",
    message: "Not open to students with credit for {courses}.",
    comment:
      "Shown when the student marked a course whose credit keeps them out",
  },
  exclusionsLabel: /*i18n*/ {
    id: "prerequisites.exclusionsLabel",
    message: "Not open to students with credit for",
    comment: "Label before a row of course codes",
  },
  laterHeading: /*i18n*/ {
    id: "prerequisites.laterHeading",
    message: "Courses this leads to",
  },
  laterListCount: /*i18n*/ {
    id: "prerequisites.laterListCount",
    message:
      "{count, plural, one {# course lists it} other {# courses list it}}",
    comment: "How many courses name this one in their requirement",
  },
  laterMetCount: /*i18n*/ {
    id: "prerequisites.laterMetCount",
    message:
      "Counting {code} and what you checked, the requirement is met for {count, plural, one {# of these} other {# of these}}.",
  },
  laterNone: /*i18n*/ {
    id: "prerequisites.laterNoneInGuide",
    message: "No course in the {year} Guide lists {code} as a requirement.",
  },
  showAllLater: /*i18n*/ {
    id: "prerequisites.showAllLater",
    message: "Show all {count}",
  },
  requirementMet: /*i18n*/ {
    id: "prerequisites.requirementMet",
    message: "Requirement met",
    comment:
      "Foot of a course card whose requirement the student's marked courses meet",
  },
  required: /*i18n*/ {
    id: "prerequisites.required",
    message: "Required",
    comment: "Chip: every way to meet that course's requirement needs this one",
  },
  oneOption: /*i18n*/ {
    id: "prerequisites.oneOption",
    message: "One option",
    comment: "Chip: this course is one of several options in that requirement",
  },
  sameTime: /*i18n*/ {
    id: "prerequisites.sameTime",
    message: "At the same time",
    comment: "Chip: that course is taken in the same semester as this one",
  },
  unclear: /*i18n*/ {
    id: "prerequisites.unclear",
    message:
      "We couldn't fully understand this requirement, so we can't check it for you. Here's the exact wording from the Guide.",
  },
  none: /*i18n*/ {
    id: "prerequisites.none",
    message: "The Guide lists nothing this course needs first.",
  },
  showWording: /*i18n*/ {
    id: "prerequisites.showWording",
    message: "Show the Guide's exact wording",
  },
  citation: /*i18n*/ {
    id: "prerequisites.citation",
    message: "{year} Guide, page {page}",
    comment:
      "Source link to the Guide's PDF at the page with this course, such as '2026-27 Guide, page 834'",
  },
  citationNoPage: /*i18n*/ {
    id: "prerequisites.citationNoPage",
    message: "{year} Guide",
    comment: "Source link to the Guide's PDF when its page is unknown",
  },
  savedCopy: /*i18n*/ {
    id: "prerequisites.savedCopy",
    message: "Archived copy (PDF)",
    comment: "Source link to Madgrades' archived copy of the Guide's PDF",
  },
  footer: /*i18n*/ {
    id: "prerequisites.footer",
    message:
      "Madgrades isn't part of UW-Madison. Your taps stay in this browser.",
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
