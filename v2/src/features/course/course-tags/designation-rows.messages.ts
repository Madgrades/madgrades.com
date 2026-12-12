// What UW's course catalog says each Course Designation means, shortened
// from its "Course Designations" pages (2026-27 courses.pdf, pages 4 and 5),
// shown in small type under each row's value. Keyed by the category and
// value as the catalog prints them; a label with no entry shows no gloss.
// Row labels name each category in plain words.

export const designationLabelMessages = {
  genEd: /*i18n*/ {
    id: "courseTags.row.genEd",
    message: "Gen Ed",
    comment:
      "Label of a row in a course's 'Course details' section, for a general education area (Core GenEd). Its value is quoted from UW's course catalog.",
  },
  breadth: /*i18n*/ {
    id: "courseTags.row.breadth",
    message: "Breadth",
    comment:
      "Label of a row in a course's 'Course details' section, for a breadth requirement. Its value is quoted from UW's course catalog.",
  },
  level: /*i18n*/ {
    id: "courseTags.row.level",
    message: "Level",
    comment:
      "Label of a row in a course's 'Course details' section, for the course's level in the College of Letters & Science. Its value is quoted from UW's course catalog.",
  },
  lsCredit: /*i18n*/ {
    id: "courseTags.row.lsCredit",
    message: "L&S credit",
    comment:
      "Label of a row in a course's 'Course details' section, for liberal arts and science credit in the College of Letters & Science (L&S). Its value is quoted from UW's course catalog.",
  },
  communication: /*i18n*/ {
    id: "courseTags.row.communication",
    message: "Communication",
    comment:
      "Label of a row in a course's 'Course details' section, for UW's Communication requirement (Communication A or B). Its value is quoted from UW's course catalog.",
  },
  quantitativeReasoning: /*i18n*/ {
    id: "courseTags.row.quantitativeReasoning",
    message: "Quantitative Reasoning",
    comment:
      "Label of a row in a course's 'Course details' section, for UW's Quantitative Reasoning requirement (A or B). Its value is quoted from UW's course catalog.",
  },
  ethnicStudies: /*i18n*/ {
    id: "courseTags.row.ethnicStudies",
    message: "Ethnic Studies",
    comment:
      "Label of a row in a course's 'Course details' section, for UW's Ethnic Studies requirement. Its value is quoted from UW's course catalog.",
  },
  language: /*i18n*/ {
    id: "courseTags.row.language",
    message: "Language",
    comment:
      "Label of a row in a course's 'Course details' section, for a course in a language other than English, by semester. Its value is quoted from UW's course catalog.",
  },
  honors: /*i18n*/ {
    id: "courseTags.row.honors",
    message: "Honors",
    comment:
      "Label of a row in a course's 'Course details' section, for how the course gives honors credit. Its value is quoted from UW's course catalog.",
  },
  graduate: /*i18n*/ {
    id: "courseTags.row.graduate",
    message: "Graduate work",
    comment:
      "Label of a row in a course's 'Course details' section, for the Graduate School's rule on graduate-level coursework. Its value is quoted from UW's course catalog.",
  },
  workplace: /*i18n*/ {
    id: "courseTags.row.workplace",
    message: "Workplace",
    comment:
      "Label of a row in a course's 'Course details' section, for whether the course includes workplace experience. Its value is quoted from UW's course catalog.",
  },
};

export const designationGlossMessages = {
  "Core GenEd|Civics & Perspectives": /*i18n*/ {
    id: "courseTags.gloss.core-gened-civics-perspectives",
    message:
      "Experiences and contributions of persistently marginalized racial or ethnic groups in the United States",
    comment:
      "What UW's course catalog says the course designation 'Civics & Perspectives' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Communication & Literacy": /*i18n*/ {
    id: "courseTags.gloss.core-gened-communication-literacy",
    message: "Writing, reading, speaking, listening and critical thinking",
    comment:
      "What UW's course catalog says the course designation 'Communication & Literacy' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Humanities & Arts": /*i18n*/ {
    id: "courseTags.gloss.core-gened-humanities-arts",
    message:
      "Human culture, expression, history and values, through literature, philosophy, languages, music and the arts",
    comment:
      "What UW's course catalog says the course designation 'Humanities & Arts' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Mathematics & Quantitative Reasoning": /*i18n*/ {
    id: "courseTags.gloss.core-gened-mathematics-quantitative-reasoning",
    message:
      "Drawing conclusions from quantitative information with mathematics, logic, data and models",
    comment:
      "What UW's course catalog says the course designation 'Mathematics & Quantitative Reasoning' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Natural Science & Wellness": /*i18n*/ {
    id: "courseTags.gloss.core-gened-natural-science-wellness",
    message:
      "The physical and natural world through observation, experiment and theory, or physical, mental, emotional and social well-being",
    comment:
      "What UW's course catalog says the course designation 'Natural Science & Wellness' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Natural Science & Wellness + Lab": /*i18n*/ {
    id: "courseTags.gloss.core-gened-natural-science-wellness-lab",
    message:
      "Natural Science & Wellness, with active or experiential learning that applies the course content",
    comment:
      "What UW's course catalog says the course designation 'Natural Science & Wellness + Lab' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Core GenEd|Social & Behavioral Science": /*i18n*/ {
    id: "courseTags.gloss.core-gened-social-behavioral-science",
    message:
      "Individual and group behavior and social systems, with methods from fields such as psychology, sociology and economics",
    comment:
      "What UW's course catalog says the course designation 'Social & Behavioral Science' (Core GenEd) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Biological Science": /*i18n*/ {
    id: "courseTags.gloss.breadth-biological-science",
    message:
      "The structure, function, growth, origin, evolution and distribution of living organisms",
    comment:
      "What UW's course catalog says the course designation 'Biological Science' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Humanities": /*i18n*/ {
    id: "courseTags.gloss.breadth-humanities",
    message:
      "Analytical, critical and interpretive study of the human condition",
    comment:
      "What UW's course catalog says the course designation 'Humanities' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Literature": /*i18n*/ {
    id: "courseTags.gloss.breadth-literature",
    message:
      "Reading and interpreting texts in many genres and from a range of cultures",
    comment:
      "What UW's course catalog says the course designation 'Literature' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Natural Science": /*i18n*/ {
    id: "courseTags.gloss.breadth-natural-science",
    message: "Systematic study of the natural and physical world",
    comment:
      "What UW's course catalog says the course designation 'Natural Science' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Physical Science": /*i18n*/ {
    id: "courseTags.gloss.breadth-physical-science",
    message:
      "Systematic study of the physical world, such as astronomy, chemistry, physics and earth science",
    comment:
      "What UW's course catalog says the course designation 'Physical Science' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Breadth|Social Science": /*i18n*/ {
    id: "courseTags.gloss.breadth-social-science",
    message:
      "Collecting, analyzing or interpreting data to study people, groups and institutions",
    comment:
      "What UW's course catalog says the course designation 'Social Science' (Breadth) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Level|Elementary": /*i18n*/ {
    id: "courseTags.gloss.level-elementary",
    message:
      "A course associated with predominantly introductory material, usually open to all students (including first-year students)",
    comment:
      "What UW's course catalog says the course designation 'Elementary' (Level) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Level|Intermediate": /*i18n*/ {
    id: "courseTags.gloss.level-intermediate",
    message:
      "Courses with sensible prerequisites to reflect a gradual mastery of material",
    comment:
      "What UW's course catalog says the course designation 'Intermediate' (Level) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Level|Advanced": /*i18n*/ {
    id: "courseTags.gloss.level-advanced",
    message:
      "Courses with sensible prerequisites to reflect a gradual mastery of material",
    comment:
      "What UW's course catalog says the course designation 'Advanced' (Level) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "L&S Credit|L&S Liberal Arts and Science": /*i18n*/ {
    id: "courseTags.gloss.l-s-credit-l-s-liberal-arts-and-science",
    message:
      'Encourages one or more of the three "habits of the mind" of a liberal arts education, as the College of Letters & Science specifies',
    comment:
      "What UW's course catalog says the course designation 'L&S Liberal Arts and Science' (L&S Credit) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Comm QR|Communication A": /*i18n*/ {
    id: "courseTags.gloss.comm-qr-communication-a",
    message: "College-level communication skills: writing and public speaking",
    comment:
      "What UW's course catalog says the course designation 'Communication A' (Comm QR) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Comm QR|Communication B": /*i18n*/ {
    id: "courseTags.gloss.comm-qr-communication-b",
    message:
      "Substantial instruction in speaking, reading, writing and listening, with emphasis on speaking and writing",
    comment:
      "What UW's course catalog says the course designation 'Communication B' (Comm QR) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Comm QR|Quantitative Reasoning A": /*i18n*/ {
    id: "courseTags.gloss.comm-qr-quantitative-reasoning-a",
    message:
      "Introductory college-level mathematics, computer science, statistics or formal logic",
    comment:
      "What UW's course catalog says the course designation 'Quantitative Reasoning A' (Comm QR) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Comm QR|Quantitative Reasoning B": /*i18n*/ {
    id: "courseTags.gloss.comm-qr-quantitative-reasoning-b",
    message:
      "Builds on Quantitative Reasoning A to develop models, interpret data and solve problems in a field",
    comment:
      "What UW's course catalog says the course designation 'Quantitative Reasoning B' (Comm QR) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Ethnic St|Ethnic Studies": /*i18n*/ {
    id: "courseTags.gloss.ethnic-st-ethnic-studies",
    message:
      "The culture and contributions of persistently marginalized racial or ethnic groups in the United States",
    comment:
      "What UW's course catalog says the course designation 'Ethnic Studies' (Ethnic St) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Frgn Lang|1st semester language": /*i18n*/ {
    id: "courseTags.gloss.frgn-lang-1st-semester-language",
    message: "For students with no prior experience in the language",
    comment:
      "What UW's course catalog says the course designation '1st semester language' (Frgn Lang) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Frgn Lang|2nd semester language": /*i18n*/ {
    id: "courseTags.gloss.frgn-lang-2nd-semester-language",
    message: "Needs a level 1 course first; eligible for retro credit",
    comment:
      "What UW's course catalog says the course designation '2nd semester language' (Frgn Lang) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Frgn Lang|3rd semester language": /*i18n*/ {
    id: "courseTags.gloss.frgn-lang-3rd-semester-language",
    message: "Needs a level 2 course first; eligible for retro credit",
    comment:
      "What UW's course catalog says the course designation '3rd semester language' (Frgn Lang) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Frgn Lang|4th semester language": /*i18n*/ {
    id: "courseTags.gloss.frgn-lang-4th-semester-language",
    message: "Needs a level 3 course first; eligible for retro credit",
    comment:
      "What UW's course catalog says the course designation '4th semester language' (Frgn Lang) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Frgn Lang|5th + semester language": /*i18n*/ {
    id: "courseTags.gloss.frgn-lang-5th-semester-language",
    message: "Needs a level 4 or 5 course first; eligible for retro credit",
    comment:
      "What UW's course catalog says the course designation '5th + semester language' (Frgn Lang) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Honors|Accelerated Honors (!)": /*i18n*/ {
    id: "courseTags.gloss.honors-accelerated-honors",
    message: "Open to all students; gives honors credit automatically",
    comment:
      "What UW's course catalog says the course designation 'Accelerated Honors (!)' (Honors) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Honors|Honors Only Courses (H)": /*i18n*/ {
    id: "courseTags.gloss.honors-honors-only-courses-h",
    message: "Only for students declared in an honors program",
    comment:
      "What UW's course catalog says the course designation 'Honors Only Courses (H)' (Honors) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Honors|Honors Optional (%)": /*i18n*/ {
    id: "courseTags.gloss.honors-honors-optional",
    message:
      "Open to all students; you can declare an optional honors project when you enroll",
    comment:
      "What UW's course catalog says the course designation 'Honors Optional (%)' (Honors) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Grad 50%|Counts toward 50% graduate coursework requirement": /*i18n*/ {
    id: "courseTags.gloss.grad-50-counts-toward-50-graduate-coursework-requirement",
    message:
      "Counts toward the Graduate School's rule that at least half of a graduate program's credits come from graduate-level courses",
    comment:
      "What UW's course catalog says the course designation 'Counts toward 50% graduate coursework requirement' (Grad 50%) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
  "Workplace|Workplace Experience": /*i18n*/ {
    id: "courseTags.gloss.workplace-workplace-experience",
    message: "Links workplace experience to learning in an academic program",
    comment:
      "What UW's course catalog says the course designation 'Workplace Experience' (Workplace) means, shown in small type under it. Shortened from the catalog's own definition; keep its terms.",
  },
};
