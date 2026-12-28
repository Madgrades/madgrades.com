// The one line that says which students a general education tag is for, shown
// wherever a tag is explained: a course's details, a tag's list of courses
// and the search filters. Who follows which requirements is on
// gened.wisc.edu; the rest is from the 2026-27 catalog PDFs cited below.

export const genEdNoteMessages = {
  summer2026OrLater: /*i18n*/ {
    id: "genEdNote.summer2026OrLater",
    message: "For students who started college in Summer 2026 or later",
    comment:
      "Small line under a Core GenEd tag. UW-Madison's Core GenEd requirements are for students whose first college enrollment after high school, at any college, was in Summer 2026 or later.",
  },
  earlierOrDegree: /*i18n*/ {
    id: "genEdNote.earlierOrDegree",
    message:
      "For students who started college before Summer 2026, and for many degrees",
    comment:
      "Small line under a Breadth, Communication, Quantitative Reasoning or Ethnic Studies tag. These were UW-Madison's general education requirements for students who started at any college before Summer 2026; many schools and colleges also ask for them in their own degrees, whenever a student started.",
  },
  // Courses PDF, page 4: "active or experiential learning techniques", such
  // as "group discussions, debates, case studies" or dance.
  lab: /*i18n*/ {
    id: "genEdNote.lab",
    message:
      "Active learning, not always a science lab. For students who started college in Summer 2026 or later",
    comment:
      "Small line under the Core GenEd tag 'Natural Science & Wellness + Lab'. The catalog's 'Laboratory' means active or experiential learning, such as debates, case studies or dance. The second sentence is the genEdNote.summer2026OrLater message.",
  },
  // Undergraduate PDF, page 440: such a course "is eligible to count in one
  // Breadth area, but not both".
  either: /*i18n*/ {
    id: "genEdNote.either",
    message:
      "Counts in one area, not both. For students who started college before Summer 2026, and for many degrees",
    comment:
      "Small line under a Breadth tag that names two areas, such as 'Humanities or Social Science': the course can count toward either area, but only one of them. The second sentence is the genEdNote.earlierOrDegree message.",
  },
  // Undergraduate PDF, page 439 (L&S): "12 credits in Humanities, including
  // at least 6 credits in Literature". Human Ecology (page 2013) and Nursing
  // (page 2074) count Literature too; Business (page 1548) asks for each.
  humanities: /*i18n*/ {
    id: "genEdNote.humanitiesList",
    message:
      "For students who started college before Summer 2026, and for many degrees. In L&S and some other colleges, Literature courses count as Humanities too",
    comment:
      "The line under the heading of the list of courses tagged Breadth: Humanities, which leaves out courses tagged Literature. The first sentence is the genEdNote.earlierOrDegree message. L&S is the College of Letters & Science; Literature and Humanities are tags quoted from the catalog in English.",
  },
  // The same page: "12 credits in Natural Sciences, including at least one
  // 3+ credit course in Biological Science and one 3+ credit course in
  // Physical Science". Business (page 1548) counts any of the three.
  naturalScience: /*i18n*/ {
    id: "genEdNote.naturalScienceList",
    message:
      "For students who started college before Summer 2026, and for many degrees. In L&S and some other colleges, Biological and Physical Science courses count as Natural Science too",
    comment:
      "The line under the heading of the list of courses tagged Breadth: Natural Science, which leaves out courses tagged Biological Science or Physical Science. The first sentence is the genEdNote.earlierOrDegree message. L&S is the College of Letters & Science; the areas are tags quoted from the catalog in English.",
  },
  humanitiesAndNaturalScience: /*i18n*/ {
    id: "genEdNote.humanitiesAndNaturalScienceList",
    message:
      "For students who started college before Summer 2026, and for many degrees. In L&S and some other colleges, Literature courses count as Humanities too, and Biological and Physical Science courses as Natural Science",
    comment:
      "The line under the heading of a list of courses tagged Breadth: Humanities or Natural Science: the genEdNote.humanitiesList and genEdNote.naturalScienceList messages in one.",
  },
  both: /*i18n*/ {
    id: "genEdNote.both",
    message:
      "Core GenEd is for students who started college in Summer 2026 or later, the other requirements for earlier students and many degrees",
    comment:
      "The line under the heading of a list that asks for a Core GenEd area and an older requirement, such as Breadth, at once.",
  },
};
