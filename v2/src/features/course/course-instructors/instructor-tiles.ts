import { miniGradeChart } from "../../../domain/grades/mini-grade-chart.ts";
import { t } from "../../../i18n/i18n.ts";
import { attr, markup, type Markup } from "../../../ui/markup/markup.ts";
import { miniGradeChartMarkup } from "../../../ui/mini-grade-chart/mini-grade-chart.ts";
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

function miniChart(instructor: InstructorSummary): Markup | undefined {
  const chart = miniGradeChart(instructor.grades);
  if (chart === undefined) {
    return undefined;
  }
  const label = t(m.chartLabel, {
    name: instructor.name,
    grade: chart.top,
    percent: Math.round(chart.topShare * 100),
  });
  return miniGradeChartMarkup(chart, label, "ci-chart");
}

/**
 * The instructor tiles, as one string (ui/markup): a course can have over a
 * hundred, and as Astro templates they were a third of its page's render.
 */
export function instructorTilesMarkup(
  instructors: readonly InstructorSummary[],
  selectedId: string | undefined,
  links: TileLinks,
): Markup {
  const showing = t(m.showing);
  return markup`${instructors.map((instructor) => {
    const active = selectedId === instructor.id;
    const years = yearsLabel(instructor);
    const meta =
      years !== undefined || instructor.termCount !== undefined
        ? markup`<div class="ci-meta">${years === undefined ? undefined : markup`<span>${years}</span>`}${instructor.termCount === undefined ? undefined : markup`<span>${t(m.terms, { count: instructor.termCount })}</span>`}</div>`
        : undefined;
    const focusLabel = active
      ? t(m.showingLabel, { name: instructor.name })
      : t(m.filterLabel, { name: instructor.name });
    return markup`<article class="ci-tile${active ? " active" : ""}"><a class="ci-focus" href="${links.filterHref(instructor)}" aria-label="${focusLabel}"${attr("aria-current", active ? "true" : undefined)}></a><div class="ci-top"><a class="ci-profile" href="${links.profileHref(instructor)}">${instructor.name}</a>${active ? markup`<span class="card-badge">${showing}</span>` : undefined}</div>${meta}${miniChart(instructor)}</article>`;
  })}`;
}
