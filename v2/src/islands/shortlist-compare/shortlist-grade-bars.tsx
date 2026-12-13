import type { GradeShare } from "../../domain/grades/grades.ts";
import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import type { Locale } from "../../i18n/locale.ts";
import type { ShortlistCompareLabels } from "./shortlist-compare.tsx";

/** A course's grade chart on the shortlist, in either view. */
export interface ShortlistChartProps {
  readonly course: ShortlistCourse;
  /** The top of the axis every course on the shortlist shares. */
  readonly sharedMax: number;
  readonly ticks: readonly number[];
  readonly locale: Locale;
  readonly labels: ShortlistCompareLabels;
}

/** A grade's share with its bar height, in percent of the shared axis. */
export interface ShortlistGradeBar extends GradeShare {
  readonly heightPct: number;
}

/**
 * Each grade's bar on an axis every course on the shortlist shares, so the
 * bars compare across courses. A grade nobody got has no bar; any other
 * grade shows at least a sliver.
 */
export function shortlistGradeBars(
  shares: readonly GradeShare[],
  sharedMax: number,
): readonly ShortlistGradeBar[] {
  return shares.map((entry) => ({
    ...entry,
    heightPct:
      entry.count === 0
        ? 0
        : Math.max(
            2,
            Math.round(((entry.share * 100) / sharedMax) * 1000) / 10,
          ),
  }));
}

/** The shared axis's gridlines behind a course's bars. */
export function ShortlistGridlines({
  className,
  ticks,
  sharedMax,
}: {
  readonly className: string;
  readonly ticks: readonly number[];
  readonly sharedMax: number;
}) {
  return (
    <div className={className}>
      {ticks.map((tick) => (
        <span
          key={tick}
          className="shortlist-gridline"
          style={{ bottom: `${String((tick / sharedMax) * 100)}%` }}
        />
      ))}
    </div>
  );
}
