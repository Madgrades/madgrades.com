// The "Course details" section's layout (course-tags.astro), written
// into the page only where it renders (course-tags-style.astro), like
// gpa-equation-css.ts: the course page's CSS is near its budget, and
// pages without the section pay nothing. The section borrows the
// page's .course-details padding, and global h2 type.
import { minifyCss } from "../../../ui/inline-style/minify-css.ts";

export const courseTagsCss = minifyCss(`
.course-tags {
  gap: var(--space-3);
}
.course-tag-rows {
  display: grid;
  gap: var(--space-3);
  margin: 0;
}
.course-tag-row {
  display: grid;
  grid-template-columns: 11rem minmax(0, 1fr);
  align-items: baseline;
  gap: var(--space-1) var(--space-4);
  font-size: var(--font-size-sm);
}
.course-tag-row dt {
  color: var(--color-text-muted);
}
.course-tag-row dd,
.course-tag-rank {
  margin: 0;
}
.course-tag-gloss {
  display: block;
  font-size: var(--font-size-xs);
  line-height: 1.5;
  color: var(--color-text-muted);
}
.catalog-tags-note {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
@media (max-width: 767px) {
  .course-tag-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
`);
