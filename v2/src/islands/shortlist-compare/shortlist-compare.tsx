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
  mostCommonGrade,
  type Offering,
} from "../../domain/course/course-cues.ts";
import { axisMax, axisTicks } from "../../domain/grades/grade-axis.ts";
import { gpaGrades, sharesOf } from "../../domain/grades/grades.ts";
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
import "../../ui/primitives/segmented/segmented.css";
import "./shortlist-compare.css";

export interface ShortlistCompareLabels
  extends ShortlistAddCourseLabels, ShortlistBookmarkLabels {
  readonly emptyTitle: string;
  readonly emptyBody: string;
  readonly browseCourses: string;
  readonly loading: string;
  readonly loadError: string;
  readonly retry: string;
  readonly share: string;
  readonly shareTitle: string;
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
  readonly everyTerm: string;
  readonly fallOnly: string;
  readonly springOnly: string;
  readonly summerOnly: string;
  readonly occasionally: string;
  readonly springShort: string;
  readonly summerShort: string;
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
  /** Contains `{level}` placeholder. */
  readonly levelBand: string;
  readonly levelUnder100: string;
  /** Each GPA's dagger and the footnotes at the bottom of the list. */
  readonly footnotes?: ShortlistFootnoteLabels | undefined;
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

function offeringLabel(
  offering: Offering,
  labels: ShortlistCompareLabels,
): string {
  switch (offering) {
    case "every-term":
      return labels.everyTerm;
    case "fall":
      return labels.fallOnly;
    case "spring":
      return labels.springOnly;
    case "summer":
      return labels.summerOnly;
    case "occasionally":
      return labels.occasionally;
  }
}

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

function SmallGradeChart({
  course,
  sharedMax,
  ticks,
  locale,
  labels,
}: {
  readonly course: ShortlistCourse;
  readonly sharedMax: number;
  readonly ticks: readonly number[];
  readonly locale: Locale;
  readonly labels: ShortlistCompareLabels;
}) {
  if (course.grades.kind !== "graded") {
    return <p className="shortlist-no-grades">{labels.noGrades}</p>;
  }
  const shares = sharesOf(course.grades.counts);
  const topGrade = mostCommonGrade(course.grades);
  return (
    <div className="shortlist-chart-wrap">
      <div className="shortlist-chart" aria-hidden="true">
        <div className="shortlist-plot">
          <div className="shortlist-gridlines">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="shortlist-gridline"
                style={{ bottom: `${String((tick / sharedMax) * 100)}%` }}
              />
            ))}
          </div>
          <div className="shortlist-bars">
            {gpaGrades.map((grade, index) => {
              const entry = shares[index] ?? { grade, count: 0, share: 0 };
              const heightPct =
                entry.count === 0
                  ? 0
                  : Math.max(
                      2,
                      Math.round(((entry.share * 100) / sharedMax) * 1000) / 10,
                    );
              const isPeak = entry.count > 0 && grade === topGrade;
              return (
                <div className="shortlist-bar-col" key={grade}>
                  <div className="shortlist-track-wrap">
                    <div className="shortlist-track">
                      <span
                        className={
                          isPeak ? "shortlist-pct peak" : "shortlist-pct"
                        }
                        style={{ bottom: `${String(heightPct)}%` }}
                      >
                        {formatWholePercent(entry.share, locale)}
                      </span>
                      <div
                        className={
                          isPeak ? "shortlist-bar peak" : "shortlist-bar"
                        }
                        style={{ height: `${String(heightPct)}%` }}
                      />
                    </div>
                  </div>
                  <span
                    className={
                      isPeak ? "shortlist-grade peak" : "shortlist-grade"
                    }
                  >
                    {grade}
                  </span>
                </div>
              );
            })}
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
        <svg
          className="shortlist-empty-icon"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z" />
        </svg>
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
              <svg
                className="shortlist-btn-icon"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {allSaved ? (
                  <path d="m5 12 5 5 9-10" />
                ) : (
                  <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z" />
                )}
              </svg>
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
              <svg
                className="icon shortlist-view-icon"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16M15 4v16" />
              </svg>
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
              <svg
                className="icon shortlist-view-icon"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="7" height="7" rx="1.5" />
                <rect x="14" y="4" width="7" height="7" rx="1.5" />
                <rect x="3" y="13" width="7" height="7" rx="1.5" />
                <rect x="14" y="13" width="7" height="7" rx="1.5" />
              </svg>
              <span>{labels.viewCards}</span>
            </button>
          </div>
          <button
            type="button"
            className="button shortlist-btn"
            onClick={handleShare}
          >
            <svg
              className="shortlist-btn-icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
              <path d="m16 6-4-4-4 4" />
              <path d="M12 2v13" />
            </svg>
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
              <svg
                className="shortlist-btn-icon"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
              <span>{labels.clearAll}</span>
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
        <div className="shortlist-grid">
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
                  <button
                    type="button"
                    className="shortlist-remove-icon"
                    aria-label={fillTemplate(labels.removeAria, {
                      course: course.title,
                    })}
                    title={labels.remove}
                    onClick={() => {
                      handleRemove(course.code);
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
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
                        <svg
                          className="shortlist-fact-icon"
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3" y="5" width="18" height="16" rx="2" />
                          <path d="M16 3v4M8 3v4M3 10h18" />
                        </svg>
                        <span>{offeringLabel(course.offering, labels)}</span>
                      </span>
                    )}
                    {course.gradedPerYear > 0 && (
                      <span className="shortlist-size">
                        <svg
                          className="shortlist-fact-icon"
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="8" r="3" fill="currentColor" />
                          <circle cx="5" cy="10" r="2" fill="currentColor" />
                          <circle cx="19" cy="10" r="2" fill="currentColor" />
                          <path
                            d="M6 20a6 6 0 0 1 12 0zM1 19a4 4 0 0 1 5-4M23 19a4 4 0 0 0-5-4"
                            fill="currentColor"
                          />
                        </svg>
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
                            <span
                              className={
                                row.spring
                                  ? "shortlist-term-pill offered"
                                  : "shortlist-term-pill"
                              }
                            >
                              {labels.springShort}
                            </span>
                            <span
                              className={
                                row.summer
                                  ? "shortlist-term-pill offered"
                                  : "shortlist-term-pill"
                              }
                            >
                              {labels.summerShort}
                            </span>
                            <span
                              className={
                                row.fall
                                  ? "shortlist-term-pill offered"
                                  : "shortlist-term-pill"
                              }
                            >
                              {labels.fallShort}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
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
