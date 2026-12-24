import { CloseButton } from "../close-button/close-button.tsx";
import "../../ui/primitives/close-button/close-button.css";
import { useEffect, useState } from "preact/hooks";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import { fetchShortlistCourses } from "../../api/browser/shortlist-api.ts";
import {
  addStoredShortlist,
  clearStoredShortlist,
  readShortlist,
  readShortlistView,
  removeStoredShortlist,
  subscribeShortlist,
  toggleStoredShortlist,
  writeShortlist,
  writeShortlistView,
} from "../../api/browser/shortlist-storage.ts";
import {
  offeringLabel,
  type OfferingLabels,
} from "../../domain/course/course-cues.ts";
import { axisMax, axisTicks } from "../../domain/grades/grade-axis.ts";
import { sharesOf } from "../../domain/grades/grades.ts";
import {
  ShortlistGridlines,
  shortlistGradeBars,
  type ShortlistChartProps,
} from "./shortlist-grade-bars.tsx";
import {
  shareDrawerEvent,
  type ShareDrawerDetail,
} from "../../domain/share/share-url.ts";
import {
  parseShortlistViewSearch,
  shortlistLimit,
  shortlistSharePath,
  shortlistTimeframeAvailability,
  shortlistViews,
  type ShortlistCourse,
  type ShortlistOfferingCell,
  type ShortlistView,
} from "../../domain/shortlist/shortlist.ts";
import {
  timeframeAvailabilityEvent,
  type Timeframe,
} from "../../domain/terms/timeframe.ts";
import {
  ShortlistAddCourse,
  type ShortlistAddCourseLabels,
} from "./shortlist-add-course.tsx";
import {
  ShortlistBookmarkButton,
  type ShortlistBookmarkLabels,
} from "./shortlist-bookmark-button.tsx";
import { ShortlistColumnsTable } from "./shortlist-columns.tsx";
import {
  ShortlistDagger,
  ShortlistFootnotes,
  shortlistFootnoteRefs,
  type ShortlistFootnoteLabels,
} from "./shortlist-footnotes.tsx";
import { fillTemplate } from "../../i18n/fill-template.ts";
import {
  formatCompactCount,
  formatCount,
  formatPercent,
  formatShortGpa,
  formatWholePercent,
} from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";
import {
  bookmarkShape,
  calendarShape,
  cardsShape,
  checkShape,
  closeShape,
  columnsShape,
  shareShape,
  usersShape,
} from "../../ui/primitives/icon/icon-shapes.ts";
import { Icon } from "../icon/icon.tsx";
import {
  GenEdCell,
  LevelCell,
  ShortlistCatalogAttribution,
  type ShortlistCatalogAttributionLabels,
  type ShortlistDetailLabels,
} from "./shortlist-details.tsx";
import "../../ui/primitives/segmented/segmented.css";
import "./shortlist-compare.css";

export interface ShortlistCompareLabels
  extends
    ShortlistAddCourseLabels,
    ShortlistBookmarkLabels,
    OfferingLabels,
    ShortlistDetailLabels {
  readonly emptyTitle: string;
  readonly emptyBody: string;
  readonly browseCourses: string;
  readonly loading: string;
  readonly loadError: string;
  readonly retry: string;
  readonly share: string;
  readonly shareTitle: string;
  /** "Clear ({count})": empties the shortlist. */
  readonly clearAll: string;
  readonly saveAll: string;
  readonly savedAll: string;
  readonly viewMine: string;
  readonly sharedNotice: string;
  readonly sharedEmpty: string;
  readonly remove: string;
  /** Contains `{course}` placeholder. */
  readonly removeAria: string;
  readonly gpaLabel: string;
  readonly allTimeGpaLabel?: string | undefined;
  /** Contains `{count}` placeholder. */
  readonly gradesCompact: string;
  readonly noGrades: string;
  /** Contains `{count}` placeholder. */
  readonly perYear: string;
  readonly springShort: string;
  readonly summerShort: string;
  /** Under the recent terms when one has no data. */
  readonly missingTerms: string;
  readonly fallShort: string;
  readonly tableGrade: string;
  readonly tableShare: string;
  readonly tableCount: string;
  readonly viewLabel: string;
  readonly viewColumns: string;
  readonly viewCards: string;
  readonly gradesRowLabel: string;
  readonly totalGradesLabel: string;
  readonly studentsPerYearLabel: string;
  /** Contains `{count}` placeholder. */
  readonly perYearCompact: string;
  readonly whenOfferedLabel: string;
  readonly lastTaughtLabel: string;
  readonly levelLabel: string;
  readonly genEdLabel: string;
  readonly noGradesReported: string;
  readonly offeringUnknown: string;
  /** Each GPA's dagger and the footnotes at the bottom of the list. */
  readonly footnotes?: ShortlistFootnoteLabels | undefined;
  /** Catalog disclaimer and Guide citations when catalog tags are shown. */
  readonly catalogAttribution?: ShortlistCatalogAttributionLabels | undefined;
}

export interface ShortlistCompareProps {
  readonly labels: ShortlistCompareLabels;
  readonly locale: Locale;
  readonly sharedCourses?: readonly ShortlistCourse[] | undefined;
  readonly isSharedView?: boolean;
  readonly initialView?: ShortlistView | undefined;
  readonly timeframe?: Timeframe | undefined;
  readonly loadCourses?: (
    codes: readonly string[],
    signal: AbortSignal,
    timeframe?: Timeframe,
  ) => Promise<readonly ShortlistCourse[]>;
  readonly suggestClient?: BrowserApi | undefined;
}

type LoadState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly courses: readonly ShortlistCourse[] }
  | { readonly kind: "error" };

function openShortlistShare(
  codes: readonly string[],
  view: ShortlistView,
  title: string,
  timeframe?: Timeframe,
): void {
  const detail: ShareDrawerDetail = {
    url: `${window.location.origin}${shortlistSharePath(codes, view, timeframe)}`,
    title,
  };
  window.dispatchEvent(new CustomEvent(shareDrawerEvent, { detail }));
}

/** One term of a course's recent years: run, not run, or not in the data. */
function TermPill({
  cell,
  season,
}: {
  readonly cell: ShortlistOfferingCell;
  readonly season: string;
}) {
  if (cell.status === "missing") {
    return (
      <span className="shortlist-term-pill missing" title={cell.label}>
        <span aria-hidden="true">{season}</span>
        <span className="visually-hidden">{cell.label}</span>
      </span>
    );
  }
  return (
    <span
      className={
        cell.status === "offered"
          ? "shortlist-term-pill offered"
          : "shortlist-term-pill"
      }
    >
      {season}
    </span>
  );
}

function SmallGradeChart({
  course,
  sharedMax,
  ticks,
  locale,
  labels,
}: ShortlistChartProps) {
  if (course.grades.kind !== "graded") {
    return <p className="shortlist-no-grades">{labels.noGrades}</p>;
  }
  const shares = sharesOf(course.grades.counts);
  return (
    <div className="shortlist-chart-wrap">
      <div className="shortlist-chart" aria-hidden="true">
        <div className="shortlist-plot">
          <ShortlistGridlines
            className="shortlist-gridlines"
            ticks={ticks}
            sharedMax={sharedMax}
          />
          <div className="shortlist-bars">
            {shortlistGradeBars(shares, sharedMax).map((entry) => (
              <div className="shortlist-bar-col" key={entry.grade}>
                <div className="shortlist-track-wrap">
                  <div className="shortlist-track">
                    <span
                      className="shortlist-pct"
                      style={{ bottom: `${String(entry.heightPct)}%` }}
                    >
                      {formatWholePercent(entry.share, locale)}
                    </span>
                    <div
                      className="shortlist-bar"
                      style={{ height: `${String(entry.heightPct)}%` }}
                    />
                  </div>
                </div>
                <span className="shortlist-grade">{entry.grade}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="visually-hidden">
        <table>
          <caption>{course.title}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.tableGrade}</th>
              <th scope="col">{labels.tableShare}</th>
              <th scope="col">{labels.tableCount}</th>
            </tr>
          </thead>
          <tbody>
            {shares.map((entry) => (
              <tr key={entry.grade}>
                <th scope="row">{entry.grade}</th>
                <td>{formatPercent(entry.share, locale)}</td>
                <td>{formatCount(entry.count, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Side-by-side comparison for saved courses, from localStorage or a shared URL. */
export function ShortlistCompare({
  labels,
  locale,
  sharedCourses,
  isSharedView = false,
  initialView,
  timeframe,
  loadCourses = fetchShortlistCourses,
  suggestClient,
}: ShortlistCompareProps) {
  const [codes, setCodes] = useState<readonly string[]>(() =>
    isSharedView ? (sharedCourses ?? []).map((c) => c.code) : [],
  );
  const [state, setState] = useState<LoadState>(() =>
    isSharedView
      ? { kind: "ready", courses: sharedCourses ?? [] }
      : { kind: "idle" },
  );
  const [retryToken, setRetryToken] = useState(0);
  const [savedCodes, setSavedCodes] = useState<readonly string[]>([]);
  const [view, setView] = useState<ShortlistView>(
    initialView ?? shortlistViews.columns,
  );

  useEffect(() => {
    const urlView = parseShortlistViewSearch(window.location.search);
    if (urlView !== undefined) {
      setView(urlView);
      return;
    }
    if (initialView !== undefined) {
      return;
    }
    setView(readShortlistView());
  }, [initialView]);

  const handleViewChange = (next: ShortlistView) => {
    setView(writeShortlistView(next));
  };

  useEffect(() => {
    const sync = (next: readonly string[]) => {
      setSavedCodes(next);
      if (!isSharedView) {
        setCodes(next);
        if (next.length === 0) {
          setState({ kind: "ready", courses: [] });
        }
      }
    };
    sync(readShortlist());
    return subscribeShortlist(sync);
  }, [isSharedView]);

  useEffect(() => {
    if (isSharedView || codes.length === 0) {
      return;
    }
    const controller = new AbortController();
    setState((current) =>
      current.kind === "ready" && current.courses.length > 0
        ? current
        : { kind: "loading" },
    );
    loadCourses(codes, controller.signal, timeframe).then(
      (courses) => {
        if (!controller.signal.aborted) {
          setState({ kind: "ready", courses });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setState({ kind: "error" });
        }
      },
    );
    return () => {
      controller.abort();
    };
  }, [codes, isSharedView, loadCourses, retryToken, timeframe]);

  useEffect(() => {
    if (state.kind !== "ready") {
      return;
    }
    const detail = shortlistTimeframeAvailability(state.courses);
    window.dispatchEvent(
      new CustomEvent(timeframeAvailabilityEvent, { detail }),
    );
  }, [state]);

  const handleShare = () => {
    const activeCodes =
      state.kind === "ready" ? state.courses.map((c) => c.code) : codes;
    openShortlistShare(activeCodes, view, labels.shareTitle, timeframe);
  };

  const handleSaveShared = () => {
    const activeCodes =
      state.kind === "ready" ? state.courses.map((c) => c.code) : codes;
    writeShortlist([...readShortlist(), ...activeCodes]);
  };

  const handleToggleSaved = (code: string) => {
    toggleStoredShortlist(code);
  };

  const handleRemove = (code: string) => {
    if (!isSharedView) {
      removeStoredShortlist(code);
      return;
    }
    if (state.kind !== "ready") {
      return;
    }
    const nextCourses = state.courses.filter((course) => course.code !== code);
    const nextCodes = nextCourses.map((course) => course.code);
    setCodes(nextCodes);
    setState({ kind: "ready", courses: nextCourses });
    window.history.replaceState(
      null,
      "",
      shortlistSharePath(nextCodes, undefined, timeframe),
    );
  };

  if (state.kind === "idle" || state.kind === "loading") {
    return (
      <div className="shortlist-state shortlist-local-mount" role="status">
        <p>{labels.loading}</p>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="shortlist-state shortlist-local-mount" role="alert">
        <p>{labels.loadError}</p>
        <button
          type="button"
          className="button shortlist-btn"
          onClick={() => {
            setRetryToken((n) => n + 1);
          }}
        >
          {labels.retry}
        </button>
      </div>
    );
  }

  const { courses } = state;

  const canAddMore = !isSharedView && codes.length < shortlistLimit;

  if (courses.length === 0) {
    return (
      <div
        className={
          isSharedView
            ? "shortlist-empty"
            : "shortlist-empty shortlist-local-mount"
        }
      >
        <Icon
          shape={bookmarkShape}
          size={28}
          className="shortlist-empty-icon"
        />
        <h2>{isSharedView ? labels.sharedEmpty : labels.emptyTitle}</h2>
        <p>{labels.emptyBody}</p>
        {canAddMore && (
          <ShortlistAddCourse
            existingCodes={codes}
            onAdd={(code) => {
              addStoredShortlist(code);
            }}
            labels={labels}
            client={suggestClient}
          />
        )}
        <div className="shortlist-actions">
          <a className="button button-primary shortlist-btn" href="/search">
            {labels.browseCourses}
          </a>
          {isSharedView && (
            <a className="button shortlist-btn" href="/shortlist">
              {labels.viewMine}
            </a>
          )}
        </div>
      </div>
    );
  }

  const maxShare = Math.max(
    0,
    ...courses.flatMap((course) =>
      course.grades.kind === "graded"
        ? sharesOf(course.grades.counts).map((b) => b.share)
        : [],
    ),
  );
  const sharedMax = axisMax(maxShare);
  const ticks = axisTicks(sharedMax);
  // A detail row shows only when some course has its data, so the cards'
  // rows line up with the table's and a Labs row stays off with its flag.
  const detailRows = [
    ...(courses.some((course) => course.catalogLevel !== undefined)
      ? [{ label: labels.levelLabel, Cell: LevelCell }]
      : []),
    ...(courses.some((course) => course.genEd !== undefined)
      ? [{ label: labels.genEdLabel, Cell: GenEdCell }]
      : []),
  ];
  // The card rows every course has: codes, title, GPA, chart and facts.
  const cardRows = 5;

  const savedSet = new Set(savedCodes);
  const footnoteRefs = shortlistFootnoteRefs(courses);
  const isSavedFull = savedSet.size >= shortlistLimit;
  const allSaved =
    courses.length > 0 && courses.every((course) => savedSet.has(course.code));

  return (
    <div className={isSharedView ? undefined : "shortlist-local-mount"}>
      {isSharedView && (
        <div className="shortlist-shared-banner">
          <span className="shortlist-shared-label">{labels.sharedNotice}</span>
          <div className="shortlist-shared-actions">
            <button
              type="button"
              className="button button-primary shortlist-btn"
              onClick={handleSaveShared}
              disabled={allSaved}
            >
              <Icon
                shape={allSaved ? checkShape : bookmarkShape}
                size={15}
                className="shortlist-btn-icon"
              />
              <span className="shortlist-label-box">
                <span className="shortlist-label">
                  {allSaved ? labels.savedAll : labels.saveAll}
                </span>
                <span className="shortlist-label-reserve" aria-hidden="true">
                  {labels.saveAll}
                </span>
                <span className="shortlist-label-reserve" aria-hidden="true">
                  {labels.savedAll}
                </span>
              </span>
            </button>
            <a className="button shortlist-btn" href="/shortlist">
              {labels.viewMine}
            </a>
          </div>
        </div>
      )}

      <div
        className={
          isSharedView
            ? "shortlist-toolbar shortlist-toolbar-shared"
            : "shortlist-toolbar"
        }
      >
        {!isSharedView && canAddMore && (
          <ShortlistAddCourse
            existingCodes={codes}
            onAdd={(code) => {
              addStoredShortlist(code);
            }}
            labels={labels}
            client={suggestClient}
          />
        )}
        <div className="shortlist-actions">
          <div
            className="segmented"
            role="group"
            data-segmented
            aria-label={labels.viewLabel}
          >
            <button
              type="button"
              className="segment"
              aria-pressed={view === shortlistViews.columns}
              onClick={() => {
                handleViewChange(shortlistViews.columns);
              }}
            >
              <Icon
                shape={columnsShape}
                size={14}
                className="shortlist-view-icon"
              />
              <span>{labels.viewColumns}</span>
            </button>
            <button
              type="button"
              className="segment"
              aria-pressed={view === shortlistViews.cards}
              onClick={() => {
                handleViewChange(shortlistViews.cards);
              }}
            >
              <Icon
                shape={cardsShape}
                size={14}
                className="shortlist-view-icon"
              />
              <span>{labels.viewCards}</span>
            </button>
          </div>
          <button
            type="button"
            className="button shortlist-btn"
            onClick={handleShare}
          >
            <Icon shape={shareShape} size={15} className="shortlist-btn-icon" />
            <span>{labels.share}</span>
          </button>
          {!isSharedView && (
            <button
              type="button"
              className="button shortlist-btn"
              onClick={() => {
                clearStoredShortlist();
              }}
            >
              <Icon
                shape={closeShape}
                size={15}
                className="shortlist-btn-icon"
              />
              <span>
                {fillTemplate(labels.clearAll, {
                  count: formatCount(codes.length, locale),
                })}
              </span>
            </button>
          )}
        </div>
      </div>

      {view === shortlistViews.columns ? (
        <ShortlistColumnsTable
          courses={courses}
          sharedMax={sharedMax}
          ticks={ticks}
          locale={locale}
          labels={labels}
          isSharedView={isSharedView}
          savedCodes={savedSet}
          isSavedFull={isSavedFull}
          footnoteRefs={footnoteRefs}
          onToggleSave={handleToggleSaved}
          onRemove={handleRemove}
        />
      ) : (
        <div
          className="shortlist-grid"
          style={{ "--card-rows": String(cardRows + detailRows.length) }}
        >
          {courses.map((course) => (
            <article className="shortlist-col" key={course.code}>
              <div className="shortlist-col-top">
                <div className="shortlist-codes course-code">
                  {course.listings.map((listing) => (
                    <span key={listing}>{listing}</span>
                  ))}
                </div>
                <div className="shortlist-col-head-actions">
                  {isSharedView && (
                    <ShortlistBookmarkButton
                      code={course.code}
                      courseTitle={course.title}
                      isSaved={savedSet.has(course.code)}
                      isFull={isSavedFull}
                      labels={labels}
                      onToggle={handleToggleSaved}
                      compact
                    />
                  )}
                  <CloseButton
                    size="field"
                    className="shortlist-remove-icon"
                    label={fillTemplate(labels.removeAria, {
                      course: course.title,
                    })}
                    title={labels.remove}
                    onClick={() => {
                      handleRemove(course.code);
                    }}
                  />
                </div>
              </div>

              <a className="shortlist-title" href={course.href}>
                {course.title}
              </a>

              {course.gpa !== undefined && (
                <div className="shortlist-gpa-block">
                  <div className="shortlist-gpa-row">
                    <span className="numeral shortlist-gpa-num">
                      {formatShortGpa(course.gpa, locale)}
                    </span>
                    <span className="shortlist-gpa-text">
                      <span className="shortlist-gpa-label">
                        {course.timeframeFallback !== undefined
                          ? (labels.allTimeGpaLabel ?? labels.gpaLabel)
                          : labels.gpaLabel}
                        {labels.footnotes !== undefined && (
                          <ShortlistDagger
                            footnote={footnoteRefs.get(course.code)}
                            ariaLabel={fillTemplate(
                              labels.footnotes.daggerAria,
                              { course: course.title },
                            )}
                          />
                        )}
                      </span>
                      {course.gpaPlace !== undefined && (
                        <span className="shortlist-gpa-place">
                          {course.gpaPlace}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="shortlist-submeta">
                    <span>
                      {fillTemplate(labels.gradesCompact, {
                        count: formatCompactCount(course.totalGraded, locale),
                      })}
                    </span>
                    {course.range !== undefined && <span>{course.range}</span>}
                  </div>
                  {course.timeframeFallback !== undefined && (
                    <p className="shortlist-fallback-notice" role="status">
                      {course.timeframeFallback}
                    </p>
                  )}
                </div>
              )}

              <SmallGradeChart
                course={course}
                sharedMax={sharedMax}
                ticks={ticks}
                locale={locale}
                labels={labels}
              />

              {(course.offering !== undefined || course.gradedPerYear > 0) && (
                <div className="shortlist-facts">
                  <div className="shortlist-cadence-head">
                    {course.offering !== undefined && (
                      <span className="shortlist-cadence">
                        <Icon
                          shape={calendarShape}
                          size={13}
                          className="shortlist-fact-icon"
                        />
                        <span>{offeringLabel(course.offering, labels)}</span>
                      </span>
                    )}
                    {course.gradedPerYear > 0 && (
                      <span className="shortlist-size">
                        <Icon
                          shape={usersShape}
                          size={13}
                          className="shortlist-fact-icon"
                        />
                        <span>
                          {fillTemplate(labels.perYear, {
                            count: formatCount(course.gradedPerYear, locale),
                          })}
                        </span>
                      </span>
                    )}
                  </div>
                  {course.recentYears.length > 0 && (
                    <div className="shortlist-years">
                      {course.recentYears.map((row) => (
                        <div className="shortlist-year-row" key={row.year}>
                          <span className="shortlist-year-label">
                            {row.year}
                          </span>
                          <div className="shortlist-year-terms">
                            <TermPill
                              cell={row.spring}
                              season={labels.springShort}
                            />
                            <TermPill
                              cell={row.summer}
                              season={labels.summerShort}
                            />
                            <TermPill
                              cell={row.fall}
                              season={labels.fallShort}
                            />
                          </div>
                        </div>
                      ))}
                      {course.recentYears.some((row) =>
                        [row.spring, row.summer, row.fall].some(
                          ({ status }) => status === "missing",
                        ),
                      ) && (
                        <p className="shortlist-years-note">
                          {labels.missingTerms}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {detailRows.map(({ label, Cell }, index) => (
                // Each detail is its own subgrid row, so its label lines up
                // across the cards whatever the rows above hold.
                <dl
                  key={label}
                  className={
                    index === 0
                      ? "shortlist-details shortlist-details-first"
                      : "shortlist-details"
                  }
                  style={{ gridRow: String(cardRows + index + 1) }}
                >
                  <dt>{label}</dt>
                  <dd>
                    <Cell course={course} labels={labels} />
                  </dd>
                </dl>
              ))}
            </article>
          ))}
        </div>
      )}
      {labels.catalogAttribution !== undefined && (
        <ShortlistCatalogAttribution
          courses={courses}
          labels={labels.catalogAttribution}
        />
      )}
      {labels.footnotes !== undefined && (
        <ShortlistFootnotes
          courses={courses}
          refs={footnoteRefs}
          labels={labels.footnotes}
          locale={locale}
          timeframe={timeframe}
        />
      )}
    </div>
  );
}
