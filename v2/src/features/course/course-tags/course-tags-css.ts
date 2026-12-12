// The Labs course tags' layout (the tags are StatBadges), written into the
// page only where a tag renders (course-tags-style.astro), like
// gpa-equation-css.ts: the course page's CSS is near its budget, and
// visitors without the experiments pay nothing.
export const courseTagsCss = `
.course-tag-rank {
  margin: 0;
  font-size: var(--font-size-sm);
}
.course-tags {
  display: grid;
  gap: var(--space-3);
}
.catalog-tags-title {
  margin: 0 0 var(--space-2);
  font-family: var(--font-sans);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
}
.catalog-tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.catalog-tags-list .stat-badge {
  padding-block: 0.3rem;
  white-space: normal;
}
.catalog-tags-note {
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
`;
