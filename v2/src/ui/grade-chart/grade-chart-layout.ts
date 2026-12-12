import { mostCommonGrade } from "../../domain/course/course-cues.ts";
import {
  gpaGrades,
  gpaOf,
  sharesOf,
  type GradeCounts,
} from "../../domain/grades/grades.ts";
import {
  nonLetterGrades,
  nonLetterTotal,
  type NonLetterCounts,
  type NonLetterGrade,
} from "../../domain/grades/non-letter-grades.ts";
import { formatPercent, formatShortGpa } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import {
  nonLetterGradesMessages as nlm,
  nonLetterNameMessage,
} from "../non-letter-grades/non-letter-grades.messages.ts";
import { axisMax, axisTicks } from "./grade-axis.ts";
import { gradeChartMessages as m } from "./grade-chart.messages.ts";
import type { GradeSeries } from "./grade-series.ts";

/** A series drawn with A to F grades. */
export type LetterSeries = GradeSeries & {
  readonly counts: GradeCounts;
};

/** A series drawn with its non-letter grades. */
export type NonLetterSeries = GradeSeries & {
  readonly nonLetterCounts: NonLetterCounts;
};

/** One bar: a series' share of one grade. */
export interface BarEntry {
  readonly tone: GradeSeries["tone"];
  readonly share: number;
  readonly count: number;
  readonly heightPct: number;
  readonly isPeak: boolean;
  /** The bar's tooltip, naming the grade, share and count. */
  readonly title: string;
}

/** One grade on the X-axis, with a bar per series. */
export interface BarColumn {
  /** The axis label: a letter grade, or a non-letter code. */
  readonly grade: string;
  /** The grade as the table and tooltips name it, such as "CR (Credit)". */
  readonly label: string;
  readonly isSinglePeak: boolean;
  readonly pairMaxHeightPct: number;
  readonly entries: readonly BarEntry[];
}

/** One series in the legend and the table. */
export interface BarSeries {
  readonly name: string;
  readonly tone: GradeSeries["tone"];
  readonly legend: string;
  /**
   * With an `href`: the legend split around the series' name, so the name
   * alone links there whatever order the translation puts it in.
   */
  readonly linked?:
    | { readonly href: string; readonly before: string; readonly after: string }
    | undefined;
  readonly footnote: GradeSeries["footnote"];
}

/** A vertical bar chart: A to F grades, or non-letter grades only. */
export interface Bars {
  readonly kind: "letters" | "non-letter";
  readonly series: readonly BarSeries[];
  readonly columns: readonly BarColumn[];
  readonly max: number;
  readonly ticks: readonly number[];
}

/**
 * What a grade chart draws for its series. Two series are compared like
 * with like only: A to F grades when both have them, else non-letter grades
 * when both have them, else the second (the selection) alone, with a note
 * saying what the other lacks.
 */
export interface GradeChartLayout {
  /** The series with A to F grades the chart draws: none, one or two. */
  readonly letters: readonly LetterSeries[];
  /** Two series' non-letter grades side by side, when that is the comparison. */
  readonly nonLetterPair: readonly NonLetterSeries[];
  /** One series' non-letter grades as a list, when it has no A to F grades. */
  readonly nonLetterOnly: NonLetterSeries | undefined;
  readonly bars: Bars | undefined;
  /** Says plainly what could not be compared. */
  readonly notes: readonly string[];
}

function lettersOf(s: GradeSeries): LetterSeries | undefined {
  return s.grades.kind === "graded"
    ? { ...s, counts: s.grades.counts }
    : undefined;
}

function nonLettersOf(s: GradeSeries): NonLetterSeries | undefined {
  return s.nonLetter?.kind === "some"
    ? { ...s, nonLetterCounts: s.nonLetter.counts }
    : undefined;
}

/** The grade as tables and tooltips name it, such as "CR (Credit)". */
export function nonLetterLabel(grade: NonLetterGrade): string {
  const meaning = t(nonLetterNameMessage[grade]);
  return grade === "Other"
    ? meaning
    : t(nlm.codeLabel, { code: grade, name: meaning });
}

function heightOf(count: number, share: number, max: number): number {
  return count === 0
    ? 0
    : Math.max(2, Math.round(((share * 100) / max) * 1000) / 10);
}

interface ColumnInput {
  readonly grade: string;
  readonly label: string;
  /** Each series' share and count of this grade, in series order. */
  readonly values: readonly {
    readonly share: number;
    readonly count: number;
  }[];
}

function barsOf(
  kind: Bars["kind"],
  series: readonly BarSeries[],
  peaks: readonly (string | undefined)[],
  inputs: readonly ColumnInput[],
): Bars {
  const paired = series.length > 1;
  const max = axisMax(
    Math.max(0, ...inputs.flatMap((c) => c.values.map((v) => v.share))),
  );
  const columns = inputs.map((input): BarColumn => {
    const entries = input.values.map((value, index): BarEntry => {
      const heightPct = heightOf(value.count, value.share, max);
      return {
        tone: series[index]?.tone ?? "primary",
        share: value.share,
        count: value.count,
        heightPct,
        isPeak: value.count > 0 && input.grade === peaks[index],
        title: t(m.bar, {
          grade: input.label,
          share: formatPercent(value.share),
          count: value.count,
        }),
      };
    });
    return {
      grade: input.grade,
      label: input.label,
      isSinglePeak: !paired && input.grade === peaks[0],
      pairMaxHeightPct: Math.max(0, ...entries.map((e) => e.heightPct)),
      entries,
    };
  });
  return { kind, series, columns, max, ticks: axisTicks(max) };
}

const nameSlot = "\u0000";

function linkedLegend(s: LetterSeries, gpa: string): BarSeries["linked"] {
  if (s.href === undefined) {
    return undefined;
  }
  const [before = "", after = ""] = t(m.legend, { name: nameSlot, gpa }).split(
    nameSlot,
  );
  return { href: s.href, before, after };
}

function letterBars(letters: readonly LetterSeries[]): Bars {
  const shares = letters.map((s) => sharesOf(s.counts));
  return barsOf(
    "letters",
    letters.map((s) => ({
      name: s.name,
      tone: s.tone,
      legend: t(m.legend, {
        name: s.name,
        gpa: formatShortGpa(gpaOf(s.counts)),
      }),
      linked: linkedLegend(s, formatShortGpa(gpaOf(s.counts))),
      footnote: s.footnote,
    })),
    letters.map((s) => mostCommonGrade({ kind: "graded", counts: s.counts })),
    gpaGrades.map((grade, index) => ({
      grade,
      label: grade,
      values: shares.map(
        (list) => list[index] ?? { grade, count: 0, share: 0 },
      ),
    })),
  );
}

function nonLetterBars(pair: readonly NonLetterSeries[]): Bars {
  const totals = pair.map((s) => nonLetterTotal(s.nonLetterCounts));
  const grades = nonLetterGrades.filter((grade) =>
    pair.some((s) => s.nonLetterCounts[grade] > 0),
  );
  const peaks = pair.map((s) =>
    grades.reduce<NonLetterGrade | undefined>(
      (best, grade) =>
        best === undefined || s.nonLetterCounts[grade] > s.nonLetterCounts[best]
          ? grade
          : best,
      undefined,
    ),
  );
  return barsOf(
    "non-letter",
    pair.map((s, index) => ({
      name: s.name,
      tone: s.tone,
      legend: t(m.legendNonLetter, { name: s.name, count: totals[index] ?? 0 }),
      // A non-letter count has no GPA calculation to link to.
      footnote: undefined,
    })),
    peaks,
    grades.map((grade) => ({
      grade: grade === "Other" ? nonLetterLabel(grade) : grade,
      label: nonLetterLabel(grade),
      values: pair.map((s, index) => {
        const count = s.nonLetterCounts[grade];
        const total = totals[index] ?? 0;
        return { count, share: total === 0 ? 0 : count / total };
      }),
    })),
  );
}

/** Decides what a grade chart draws for `series` (see GradeChartLayout). */
export function gradeChartLayout(
  series: readonly GradeSeries[],
): GradeChartLayout {
  const [first, second] = series;
  if (first !== undefined && second !== undefined) {
    const letters = [lettersOf(first), lettersOf(second)];
    const nonLetters = [nonLettersOf(first), nonLettersOf(second)];
    const [firstLetters, secondLetters] = letters;
    if (firstLetters !== undefined && secondLetters !== undefined) {
      const pair = [firstLetters, secondLetters];
      return {
        letters: pair,
        nonLetterPair: [],
        nonLetterOnly: undefined,
        bars: letterBars(pair),
        notes: [],
      };
    }
    const [firstNonLetter, secondNonLetter] = nonLetters;
    if (firstNonLetter !== undefined && secondNonLetter !== undefined) {
      const pair = [firstNonLetter, secondNonLetter];
      const lacking = [first, second].find((s) => s.grades.kind !== "graded");
      return {
        letters: [],
        nonLetterPair: pair,
        nonLetterOnly: undefined,
        bars: nonLetterBars(pair),
        // One side has A to F grades the other lacks: say so, not draw one.
        notes:
          firstLetters !== undefined || secondLetters !== undefined
            ? [t(m.noLettersToCompare, { name: lacking?.name ?? "" })]
            : [],
      };
    }
    // Nothing of the same kind: the selection alone, and why.
    const alone = layoutOf(second);
    const note =
      secondLetters !== undefined
        ? t(m.noLettersToCompare, { name: first.name })
        : secondNonLetter !== undefined
          ? t(m.noNonLetterToCompare, { name: first.name })
          : undefined;
    return { ...alone, notes: note === undefined ? [] : [note] };
  }
  return first === undefined
    ? {
        letters: [],
        nonLetterPair: [],
        nonLetterOnly: undefined,
        bars: undefined,
        notes: [],
      }
    : layoutOf(first);
}

function layoutOf(s: GradeSeries): GradeChartLayout {
  const letters = lettersOf(s);
  return {
    letters: letters === undefined ? [] : [letters],
    nonLetterPair: [],
    nonLetterOnly: letters === undefined ? nonLettersOf(s) : undefined,
    bars: letters === undefined ? undefined : letterBars([letters]),
    notes: [],
  };
}
