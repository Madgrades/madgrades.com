import type { MessageDescriptor } from "@lingui/core";
import type { NonLetterGrade } from "../../domain/grades/non-letter-grades.ts";

export const nonLetterGradesMessages = {
  summary: /*i18n*/ {
    id: "nonLetterGrades.summary",
    message: "{count, plural, one {# non-letter grade} other {# non-letter grades}}",
    comment:
      "Toggle label below a grade chart or on an instructor page showing total non-letter grades such as S/U, CR/N, Progress, or Incomplete.",
  },
  summaryScoped: /*i18n*/ {
    id: "nonLetterGrades.summaryScoped",
    message:
      "{count, plural, one {# non-letter grade ({scope})} other {# non-letter grades ({scope})}}",
    comment:
      "Toggle label below a paired comparison grade chart naming which series the non-letter count belongs to, such as '12 non-letter grades (Fall 2025)'.",
  },
  onlySummary: /*i18n*/ {
    id: "nonLetterGrades.onlySummary",
    message:
      "{count, plural, one {# non-letter grade (no A to F grades)} other {# non-letter grades (no A to F grades)}}",
    comment:
      "Quiet lead line when a course or selection has only non-letter grades and no A to F grades.",
  },
  onlySummaryScoped: /*i18n*/ {
    id: "nonLetterGrades.onlySummaryScoped",
    message:
      "{count, plural, one {# non-letter grade for {scope} (no A to F grades)} other {# non-letter grades for {scope} (no A to F grades)}}",
    comment:
      "Quiet lead line when a comparison selection has only non-letter grades and no A to F grades, naming the active series.",
  },
  codeLabel: /*i18n*/ {
    id: "nonLetterGrades.codeLabel",
    message: "{code} ({name})",
    comment:
      "Table row label pairing a UW-Madison grade code with its plain-language meaning, such as 'S (Satisfactory)'.",
  },
  gradeS: /*i18n*/ {
    id: "nonLetterGrades.grade.S",
    message: "Satisfactory",
    comment: "UW-Madison S grade meaning.",
  },
  gradeU: /*i18n*/ {
    id: "nonLetterGrades.grade.U",
    message: "Unsatisfactory",
    comment: "UW-Madison U grade meaning.",
  },
  gradeCR: /*i18n*/ {
    id: "nonLetterGrades.grade.CR",
    message: "Credit",
    comment: "UW-Madison CR grade meaning.",
  },
  gradeN: /*i18n*/ {
    id: "nonLetterGrades.grade.N",
    message: "No Credit",
    comment: "UW-Madison N grade meaning.",
  },
  gradeP: /*i18n*/ {
    id: "nonLetterGrades.grade.P",
    message: "Progress",
    comment: "UW-Madison P grade meaning (ongoing thesis or research).",
  },
  gradeI: /*i18n*/ {
    id: "nonLetterGrades.grade.I",
    message: "Incomplete",
    comment: "UW-Madison I grade meaning.",
  },
  gradeNW: /*i18n*/ {
    id: "nonLetterGrades.grade.NW",
    message: "No Work",
    comment: "UW-Madison NW grade meaning.",
  },
  gradeNR: /*i18n*/ {
    id: "nonLetterGrades.grade.NR",
    message: "No Report",
    comment: "UW-Madison NR grade meaning.",
  },
  gradeOther: /*i18n*/ {
    id: "nonLetterGrades.grade.Other",
    message: "Other",
    comment: "Other non-letter grades not broken out in registrar reports.",
  },
  gradeSDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.S",
    message: "Satisfactory: pass-fail credit earned, does not affect GPA.",
    comment: "Tooltip explanation of UW-Madison S grade.",
  },
  gradeUDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.U",
    message:
      "Unsatisfactory: pass-fail with no credit earned, does not affect GPA.",
    comment: "Tooltip explanation of UW-Madison U grade.",
  },
  gradeCRDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.CR",
    message:
      "Credit: credit earned on a credit/no-credit basis, does not affect GPA.",
    comment: "Tooltip explanation of UW-Madison CR grade.",
  },
  gradeNDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.N",
    message:
      "No Credit: no credit earned on a credit/no-credit basis, does not affect GPA.",
    comment: "Tooltip explanation of UW-Madison N grade.",
  },
  gradePDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.P",
    message:
      "Progress: temporary mark for a multi-term thesis or research course still underway.",
    comment: "Tooltip explanation of UW-Madison P grade.",
  },
  gradeIDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.I",
    message:
      "Incomplete: temporary mark pending remaining coursework to be finished later.",
    comment: "Tooltip explanation of UW-Madison I grade.",
  },
  gradeNWDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.NW",
    message:
      "No Work: enrolled in the course but submitted little or no work.",
    comment: "Tooltip explanation of UW-Madison NW grade.",
  },
  gradeNRDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.NR",
    message:
      "No Report: grade was not submitted when the Registrar report was published.",
    comment: "Tooltip explanation of UW-Madison NR grade.",
  },
  gradeOtherDefinition: /*i18n*/ {
    id: "nonLetterGrades.definition.Other",
    message:
      "Other non-letter marks reported by the UW-Madison Registrar that do not affect GPA.",
    comment: "Tooltip explanation of Other non-letter grades.",
  },
};

export const nonLetterNameMessage: Readonly<
  Record<NonLetterGrade, MessageDescriptor>
> = {
  S: nonLetterGradesMessages.gradeS,
  U: nonLetterGradesMessages.gradeU,
  CR: nonLetterGradesMessages.gradeCR,
  N: nonLetterGradesMessages.gradeN,
  P: nonLetterGradesMessages.gradeP,
  I: nonLetterGradesMessages.gradeI,
  NW: nonLetterGradesMessages.gradeNW,
  NR: nonLetterGradesMessages.gradeNR,
  Other: nonLetterGradesMessages.gradeOther,
};

export const nonLetterDefinitionMessage: Readonly<
  Record<NonLetterGrade, MessageDescriptor>
> = {
  S: nonLetterGradesMessages.gradeSDefinition,
  U: nonLetterGradesMessages.gradeUDefinition,
  CR: nonLetterGradesMessages.gradeCRDefinition,
  N: nonLetterGradesMessages.gradeNDefinition,
  P: nonLetterGradesMessages.gradePDefinition,
  I: nonLetterGradesMessages.gradeIDefinition,
  NW: nonLetterGradesMessages.gradeNWDefinition,
  NR: nonLetterGradesMessages.gradeNRDefinition,
  Other: nonLetterGradesMessages.gradeOtherDefinition,
};
