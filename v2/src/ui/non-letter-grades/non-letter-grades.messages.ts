import type { MessageDescriptor } from "@lingui/core";
import type { NonLetterGrade } from "../../domain/grades/non-letter-grades.ts";

export const nonLetterGradesMessages = {
  summary: /*i18n*/ {
    id: "nonLetterGrades.summary",
    message: "{count, plural, one {# non-letter grade} other {# non-letter grades}}",
    comment:
      "Toggle label below a grade chart or on an instructor page showing total non-letter grades such as S/U, CR/N, Progress, or Incomplete.",
  },
  onlySummary: /*i18n*/ {
    id: "nonLetterGrades.onlySummary",
    message:
      "{count, plural, one {# non-letter grade (no A to F grades)} other {# non-letter grades (no A to F grades)}}",
    comment:
      "Quiet lead line when a course or selection has only non-letter grades and no A to F grades.",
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
