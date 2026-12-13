import { fillTemplate } from "../../i18n/fill-template.ts";

export interface ShortlistBookmarkLabels {
  readonly saveCourse: string;
  readonly savedCourse: string;
  /** Contains `{course}` placeholder. */
  readonly saveCourseAria: string;
  /** Contains `{course}` placeholder. */
  readonly unsaveCourseAria: string;
  readonly saveFullHint: string;
}

export interface ShortlistBookmarkButtonProps {
  readonly code: string;
  readonly courseTitle: string;
  readonly isSaved: boolean;
  readonly isFull: boolean;
  readonly labels: ShortlistBookmarkLabels;
  readonly onToggle: (code: string) => void;
  /** Collapse to icon-only on narrow phone columns. */
  readonly compact?: boolean;
}

/** Per-course bookmark toggle shown on shared shortlists, reflecting localStorage state. */
export function ShortlistBookmarkButton({
  code,
  courseTitle,
  isSaved,
  isFull,
  labels,
  onToggle,
  compact = false,
}: ShortlistBookmarkButtonProps) {
  const disabled = isFull && !isSaved;
  const ariaLabel = fillTemplate(
    isSaved ? labels.unsaveCourseAria : labels.saveCourseAria,
    { course: courseTitle },
  );
  return (
    <button
      type="button"
      className={
        compact ? "shortlist-bookmark-btn is-compact" : "shortlist-bookmark-btn"
      }
      data-shortlist-bookmark={code}
      aria-pressed={isSaved ? "true" : "false"}
      aria-label={ariaLabel}
      disabled={disabled}
      title={disabled ? labels.saveFullHint : undefined}
      onClick={() => {
        onToggle(code);
      }}
    >
      <svg
        className="shortlist-bookmark-icon"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z"
          fill={isSaved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="shortlist-label-box">
        <span className="shortlist-label">
          {isSaved ? labels.savedCourse : labels.saveCourse}
        </span>
        <span className="shortlist-label-reserve" aria-hidden="true">
          {labels.saveCourse}
        </span>
        <span className="shortlist-label-reserve" aria-hidden="true">
          {labels.savedCourse}
        </span>
      </span>
    </button>
  );
}
