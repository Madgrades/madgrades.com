import { mostCommonGrade } from "../../../domain/course/course-cues.ts";
import {
  fewGradesBelow,
  gpaGrades,
  gradedTotal,
  sharesOf,
} from "../../../domain/grades/grades.ts";
import { t } from "../../../i18n/i18n.ts";
import { coordinate } from "../../../ui/chart-geometry/chart-geometry.ts";
import { attr, markup, type Markup } from "../../../ui/markup/markup.ts";
import { courseInstructorsMessages as m } from "./course-instructors.messages.ts";
import type { InstructorSummary } from "./instructor-summaries.ts";

// Every mini bar chart shares the same 0 to 100% vertical scale so tiles
// compare honestly side by side.
const chartWidth = 182;
const chartHeight = 80;
const plotTop = 4;
const plotHeight = 60;
const baselineY = plotTop + plotHeight;
const midY = plotTop + plotHeight / 2;
const labelY = 77;
const slotWidth = chartWidth / 7;
const barWidth = 18;

/** Where a tile's links go, from the course page's filters. */
export interface TileLinks {
  readonly filterHref: (instructor: InstructorSummary) => string;
  readonly profileHref: (instructor: InstructorSummary) => string;
}

function yearsLabel(instructor: InstructorSummary): string | undefined {
  if (instructor.years === undefined) {
    return undefined;
  }
  return instructor.years.first === instructor.years.last
    ? String(instructor.years.first)
    : t(m.years, {
        first: String(instructor.years.first),
        last: String(instructor.years.last),
      });
}

/** How many A to F grades a tile rests on, or undefined without any. */
function gradeCount(instructor: InstructorSummary): number | undefined {
  return instructor.grades.kind === "graded"
    ? gradedTotal(instructor.grades.counts)
    : undefined;
}

/** "1,240 grades", or "only 12 grades" under `fewGradesBelow` (#724). */
function gradesLabel(count: number): string {
  return count < fewGradesBelow
    ? t(m.fewGrades, { count })
    : t(m.grades, { count });
}

const gradeX = (index: number) => coordinate(index * slotWidth + slotWidth / 2);

/** Which grade a chart singles out: its most common, or none (few grades). */
type Emphasis = number | "none";

const axisId = (emphasis: Emphasis) => `ci-axis-${String(emphasis)}`;

/**
 * What charts with the same emphasis draw alike: the midline, the baseline
 * and every grade's label but the singled-out one. A tile draws it by
 * reference and adds its bars and its emphasized label, so over a hundred
 * tiles don't each repeat it.
 */
function axisMarkup(emphasis: Emphasis): Markup {
  return markup`<g id="${axisId(emphasis)}"><path class="ci-mid" d="M0,${midY}H${chartWidth}"/><path class="ci-base" d="M0,${baselineY}H${chartWidth}"/>${gpaGrades.map(
    (grade, index) =>
      index === emphasis
        ? undefined
        : markup`<text x="${gradeX(index)}" y="${labelY}" class="ci-grade">${grade}</text>`,
  )}</g>`;
}

interface MiniChart {
  readonly emphasis: Emphasis;
  readonly svg: Markup;
}

/**
 * A tile's bars. Under `fewGradesBelow` grades they are faded, as GPA by
 * term fades a term's bar (#720), and no grade is singled out.
 */
function miniChart(instructor: InstructorSummary): MiniChart | undefined {
  const shares =
    instructor.grades.kind === "graded"
      ? sharesOf(instructor.grades.counts)
      : [];
  const top = mostCommonGrade(instructor.grades);
  const topIndex = shares.findIndex((s) => s.grade === top);
  const topShare = shares[topIndex];
  if (top === undefined || topShare === undefined) {
    return undefined;
  }
  const few = (gradeCount(instructor) ?? 0) < fewGradesBelow;
  const emphasis: Emphasis = few ? "none" : topIndex;
  const label = t(m.chartLabel, {
    name: instructor.name,
    grade: top,
    percent: Math.round(topShare.share * 100),
  });
  const bars = shares.map((s, index) => {
    const h = s.count === 0 ? 0 : Math.max(1.5, s.share * plotHeight);
    return h > 0
      ? markup`<rect x="${coordinate(index * slotWidth + (slotWidth - barWidth) / 2)}" y="${coordinate(baselineY - h)}" width="${barWidth}" height="${coordinate(h)}" rx="2"${index === emphasis ? markup` class="top"` : undefined}/>`
      : undefined;
  });
  const topLabel =
    emphasis === "none"
      ? undefined
      : markup`<text x="${gradeX(emphasis)}" y="${labelY}" class="ci-grade top">${top}</text>`;
  return {
    emphasis,
    svg: markup`<svg class="ci-chart${few ? " few" : ""}" viewBox="0 0 ${chartWidth} ${chartHeight}" role="img" aria-label="${label}"><title>${label}</title><use href="#${axisId(emphasis)}"/>${bars}${topLabel}</svg>`,
  };
}

/** The tiles and the shared chart parts they draw by reference. */
export interface InstructorTiles {
  /** An undrawn SVG of the axes the tiles use, if any tile has a chart. */
  readonly axes: Markup | undefined;
  readonly tiles: Markup;
}

/**
 * The instructor tiles, as one string (ui/markup): a course can have over a
 * hundred, and as Astro templates they were a third of its page's render.
 */
export function instructorTilesMarkup(
  instructors: readonly InstructorSummary[],
  selectedId: string | undefined,
  links: TileLinks,
): InstructorTiles {
  const showing = t(m.showing);
  const emphases = new Set<Emphasis>();
  const tiles = markup`${instructors.map((instructor) => {
    const active = selectedId === instructor.id;
    const years = yearsLabel(instructor);
    const count = gradeCount(instructor);
    const meta =
      years !== undefined ||
      instructor.termCount !== undefined ||
      count !== undefined
        ? markup`<div class="ci-meta">${years === undefined ? undefined : markup`<span>${years}</span>`}${instructor.termCount === undefined ? undefined : markup`<span>${t(m.terms, { count: instructor.termCount })}</span>`}${count === undefined ? undefined : markup`<span>${gradesLabel(count)}</span>`}</div>`
        : undefined;
    const focusLabel = active
      ? t(m.showingLabel, { name: instructor.name })
      : t(m.filterLabel, { name: instructor.name });
    const chart = miniChart(instructor);
    if (chart !== undefined) {
      emphases.add(chart.emphasis);
    }
    return markup`<article class="ci-tile${active ? " active" : ""}"><a class="ci-focus" href="${links.filterHref(instructor)}" aria-label="${focusLabel}"${attr("aria-current", active ? "true" : undefined)}></a><div class="ci-top"><a class="ci-profile" href="${links.profileHref(instructor)}">${instructor.name}</a>${active ? markup`<span class="card-badge">${showing}</span>` : undefined}</div>${meta}${chart?.svg}</article>`;
  })}`;
  // Not drawn itself (`hidden` does not hide SVG); `<use>` draws its parts.
  const axes =
    emphases.size === 0
      ? undefined
      : markup`<svg style="display:none"><defs>${[...emphases].map((emphasis) => axisMarkup(emphasis))}</defs></svg>`;
  return { axes, tiles };
}
