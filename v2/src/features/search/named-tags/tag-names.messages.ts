import type { MessageDescriptor } from "@lingui/core";

// What people type in the search box for the course catalog's tags, in each
// language, so "族裔研究" finds Ethnic Studies though the catalog prints its
// tags in English. Each message is a list; the English ones are read beside
// the page's own language. api-v2 matches single English names itself
// (api.madgrades.com v2/src/data/search/designations.rs); these serve the
// other languages and two tags named at once (named-tags.ts).

/** Words that name every tag of a kind, keyed by the catalog's category. */
export const tagCategoryNameMessages: Readonly<
  Record<string, MessageDescriptor>
> = {
  "Core GenEd": /*i18n*/ {
    id: "tagNames.coreGenEd",
    message:
      "core gened, core gen ed, core general education, gened, gen ed, gen eds, geneds, general education",
    comment:
      "Search words, separated by commas and never shown: everything a student might type in your language for UW-Madison's general education requirements, such as 'general education'. English words work in every language, so list only your language's, or keep one of these if it has none.",
  },
  Breadth: /*i18n*/ {
    id: "tagNames.breadth",
    message: "breadth",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Breadth requirement. English words work too.",
  },
};

/** Words that name one tag, keyed by its category and value. */
export const tagNameMessages: Readonly<Record<string, MessageDescriptor>> = {
  "Core GenEd|Communication & Literacy": /*i18n*/ {
    id: "tagNames.communicationAndLiteracy",
    message: "communication and literacy",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Communication & Literacy requirement. English words work too.",
  },
  "Core GenEd|Mathematics & Quantitative Reasoning": /*i18n*/ {
    id: "tagNames.mathematicsAndQuantitativeReasoning",
    message: "mathematics and quantitative reasoning",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Mathematics & Quantitative Reasoning requirement. English words work too.",
  },
  "Core GenEd|Civics & Perspectives": /*i18n*/ {
    id: "tagNames.civics",
    message: "civics and perspectives, civics",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Civics & Perspectives requirement. English words work too.",
  },
  "Core GenEd|Humanities & Arts": /*i18n*/ {
    id: "tagNames.humanitiesAndArts",
    message: "humanities and arts, humanities",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Humanities & Arts requirement, the shorter 'humanities' included. English words work too.",
  },
  "Core GenEd|Social & Behavioral Science": /*i18n*/ {
    id: "tagNames.socialAndBehavioralScience",
    message:
      "social and behavioral science, social and behavioral sciences, social science, social sciences, soc sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Social & Behavioral Science requirement, the shorter 'social science' included. English words work too.",
  },
  "Core GenEd|Natural Science & Wellness": /*i18n*/ {
    id: "tagNames.naturalScienceAndWellness",
    message:
      "natural science and wellness, natural science, natural sciences, nat sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Natural Science & Wellness requirement, the shorter 'natural science' included. English words work too.",
  },
  "Breadth|Humanities": /*i18n*/ {
    id: "tagNames.humanities",
    message: "humanities",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Humanities requirement. English words work too.",
  },
  "Breadth|Literature": /*i18n*/ {
    id: "tagNames.literature",
    message: "literature",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Literature requirement. English words work too.",
  },
  "Breadth|Social Science": /*i18n*/ {
    id: "tagNames.socialScience",
    message: "social science, social sciences, soc sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Social Science requirement. English words work too.",
  },
  "Breadth|Natural Science": /*i18n*/ {
    id: "tagNames.naturalScience",
    message: "natural science, natural sciences, nat sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Natural Science requirement. English words work too.",
  },
  "Breadth|Biological Science": /*i18n*/ {
    id: "tagNames.biologicalScience",
    message: "biological science, biological sciences, bio sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Biological Science requirement. English words work too.",
  },
  "Breadth|Physical Science": /*i18n*/ {
    id: "tagNames.physicalScience",
    message: "physical science, physical sciences, phys sci",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Physical Science requirement (physics, chemistry and the like). English words work too.",
  },
  "Comm QR|Communication A": /*i18n*/ {
    id: "tagNames.communicationA",
    message: "communication a, communication part a, comm a, comma",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Communication A requirement. English words work too.",
  },
  "Comm QR|Communication B": /*i18n*/ {
    id: "tagNames.communicationB",
    message: "communication b, communication part b, comm b, commb",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Communication B requirement. English words work too.",
  },
  "Comm QR|Quantitative Reasoning A": /*i18n*/ {
    id: "tagNames.quantitativeReasoningA",
    message:
      "quantitative reasoning a, quantitative reasoning part a, quantitative reasoning, qr a, qra, qr",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Quantitative Reasoning A requirement, the name without its letter included. English words work too.",
  },
  "Comm QR|Quantitative Reasoning B": /*i18n*/ {
    id: "tagNames.quantitativeReasoningB",
    message:
      "quantitative reasoning b, quantitative reasoning part b, quantitative reasoning, qr b, qrb, qr",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for the Quantitative Reasoning B requirement, the name without its letter included. English words work too.",
  },
  "Ethnic St|Ethnic Studies": /*i18n*/ {
    id: "tagNames.ethnicStudies",
    message: "ethnic studies, ethnic study, esr",
    comment:
      "Search words, separated by commas and never shown: everything a student might type in your language for the Ethnic Studies requirement. English words work too.",
  },
  "Level|Elementary": /*i18n*/ {
    id: "tagNames.elementary",
    message: "elementary, elementary level",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for courses at the catalog's Elementary level. English words work too.",
  },
  "Level|Intermediate": /*i18n*/ {
    id: "tagNames.intermediate",
    message: "intermediate, intermediate level",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for courses at the catalog's Intermediate level. English words work too.",
  },
  "Level|Advanced": /*i18n*/ {
    id: "tagNames.advanced",
    message: "advanced, advanced level",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for courses at the catalog's Advanced level. English words work too.",
  },
  "L&S Credit|L&S Liberal Arts and Science": /*i18n*/ {
    id: "tagNames.lsCredit",
    message: "l&s credit, ls credit",
    comment:
      "Search words, separated by commas and never shown: what a student might type in your language for credit in the College of Letters & Science (L&S). English words work too.",
  },
};

/** Words that name nothing beside a tag's name. */
export const tagFillerMessage: MessageDescriptor = /*i18n*/ {
  id: "tagNames.filler",
  message:
    "and, with, a, also, both, that, meet, meets, satisfy, satisfies, course, courses, class, classes, credit, credits, easy, requirement, requirements",
  comment:
    "Search words, separated by commas and never shown: words in your language that mean nothing beside a requirement's name, as in 'easy humanities courses' or 'humanities that meet ethnic studies'. English words work too.",
};
