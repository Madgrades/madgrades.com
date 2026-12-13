import "../../ui/primitives/save-pill/save-pill.css";
import { fillTemplate } from "../../i18n/fill-template.ts";
import {
  bookmarkFilledShape,
  bookmarkShape,
} from "../../ui/primitives/icon/icon-shapes.ts";
import { Icon } from "../icon/icon.tsx";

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
        compact
          ? "save-pill shortlist-bookmark-btn is-compact"
          : "save-pill shortlist-bookmark-btn"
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
      <Icon
        shape={isSaved ? bookmarkFilledShape : bookmarkShape}
        size={14}
        className="shortlist-bookmark-icon"
      />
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
