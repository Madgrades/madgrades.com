export const whereToStartMessages = {
  chip: /*i18n*/ {
    id: "whereToStart.chip",
    message: "Where to start",
    comment:
      "Filter chip on a subject page's course list: narrows it to first courses a new student can take",
  },
  line: /*i18n*/ {
    id: "whereToStart.lineFirstCourses",
    message:
      "First courses here that at least 3 other courses build on. Others may be open to you too.",
    comment:
      "One line above the Where to start list on a subject page. 'Others' are other courses in the subject.",
  },
  noCourseHeading: /*i18n*/ {
    id: "whereToStart.noCourseHeading",
    message: "No specific course needed first",
    comment:
      "Subheading on Where to start for courses whose requisites don't require any particular course, though they may ask for something else, such as Quantitative Reasoning A",
  },
  anotherFirstHeading: /*i18n*/ {
    id: "whereToStart.anotherFirstHeading",
    message: "Placement or other courses needed first",
    comment:
      "Subheading on Where to start for courses a student enters by a placement test score or after one or more other courses",
  },
  requisites: /*i18n*/ {
    id: "whereToStart.requisites",
    message: "Requisites: {text}",
    comment:
      "Line on a course card. {text} is the catalog's own English wording, such as 'MATH 217 or 221'",
  },
  notice: /*i18n*/ {
    id: "whereToStart.notice",
    message:
      "Madgrades interprets UW-Madison's course catalog (the Guide) automatically and can make mistakes. Check the official <0>catalog</0> and your <1>Degree Audit (DARS)</1>, and confirm with your <2>academic advisor</2> before you enroll.",
    comment:
      "Warning under Where to start: links to the Guide, the Degree Audit and advising",
  },
  citation: /*i18n*/ {
    id: "whereToStart.citation",
    message: "Course requisites: {year} course catalog",
    comment:
      "Source link to the Guide edition the requisites come from: what the link shows, then the source",
  },
};
