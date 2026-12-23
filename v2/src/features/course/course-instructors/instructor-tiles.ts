import { fewGradesBelow, gradedTotal } from "../../../domain/grades/grades.ts";
import {
  miniGradeAxis,
  miniGradeChart,
} from "../../../domain/grades/mini-grade-chart.ts";
import { formatList, formatWholePercent } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { attr, markup, type Markup } from "../../../ui/markup/markup.ts";
import { courseInstructorsMessages as m } from "./course-instructors.messages.ts";
import type { InstructorSummary } from "./instructor-summaries.ts";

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

const axisId = "ci-axis";

/**
 * What every chart draws alike (domain/grades/mini-grade-chart.ts): the
 * midline, the baseline and the grade labels. A tile draws it by reference
 * and adds its bars, so over a hundred tiles don't each repeat it.
 */
function axisMarkup(): Markup {
  const axis = miniGradeAxis;
  return markup`<g id="${axisId}"><path class="gc-mid" d="M0,${axis.midY}H${axis.width}"/><path class="gc-base" d="M0,${axis.baselineY}H${axis.width}"/>${axis.labels.map(
    (label) =>
      markup`<text x="${label.x}" y="${axis.labelY}" class="gc-grade">${label.grade}</text>`,
  )}</g>`;
}

/**
 * A tile's bars, all alike: no grade is singled out, since the most common
 * grade reads as the typical one and conflicts with the average. Under
 * `fewGradesBelow` grades they are faded, as GPA by term fades a term's bar
 * (#720).
 */
function miniChart(instructor: InstructorSummary): Markup | undefined {
  const chart = miniGradeChart(instructor.grades);
  if (chart === undefined) {
    return undefined;
  }
  const label = t(m.chartShares, {
    name: instructor.name,
    shares: formatList(
      chart.shares.map((s) => `${s.grade} ${formatWholePercent(s.share)}`),
    ),
  });
  const bars = chart.bars.map((b) =>
    b.bar === undefined
      ? undefined
      : markup`<rect x="${b.bar.x}" y="${b.bar.y}" width="${chart.barWidth}" height="${b.bar.height}" rx="2"/>`,
  );
  return markup`<svg class="gc ci-chart${chart.few ? " is-few" : ""}" viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${label}"><use href="#${axisId}"/>${bars}</svg>`;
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
  options?: { readonly includeAxes?: boolean | undefined },
): InstructorTiles {
  const showing = t(m.showing);
  const charts = instructors.map(miniChart);
  const tiles = markup`${instructors.map((instructor, index) => {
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
    const chart = charts[index];
    return markup`<article class="ci-tile${active ? " active" : ""}"><a class="ci-focus" href="${links.filterHref(instructor)}" aria-label="${focusLabel}"${attr("aria-current", active ? "true" : undefined)}></a><div class="ci-top"><a class="ci-profile" href="${links.profileHref(instructor)}">${instructor.name}</a>${active ? markup`<span class="card-badge">${showing}</span>` : undefined}</div>${meta}${chart}</article>`;
  })}`;
  // Not drawn itself (`hidden` does not hide SVG); `<use>` draws its parts.
  const axes =
    options?.includeAxes === true || charts.some((chart) => chart !== undefined)
      ? markup`<svg style="display:none"><defs>${axisMarkup()}</defs></svg>`
      : undefined;
  return { axes, tiles };
}
