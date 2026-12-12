// The Labs "On this page" layout, written into the page only where the list
// renders (section-nav.astro), like course-tags-css.ts: the course page's
// CSS is at its 20 KB budget, and visitors without the experiment pay
// nothing.
//
// One list, two places. Phones and one-column pages get the "bar" copy, in
// the page's flow just below the first screen, which then holds at the top
// while the rest scrolls. Two-column pages get the "rail" copy, the last
// thing in the right column, held near the top beside the main column.
export const sectionNavCss = `
.section-nav-list {
  display: flex;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.section-nav a {
  display: flex;
  align-items: center;
  min-height: 44px;
  color: var(--color-text);
  text-decoration: none;
  white-space: nowrap;
}
.section-nav a:active {
  opacity: 0.72;
}
.section-nav-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  margin-inline: calc(var(--space-4) * -1);
  padding: var(--space-1) var(--space-4);
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-divider);
}
.section-nav-bar .section-nav-list {
  overflow-x: auto;
  scrollbar-width: none;
  mask-image: linear-gradient(to right, var(--color-text) calc(100% - var(--space-6)), transparent);
}
.section-nav-bar a {
  padding: 0 var(--space-3);
  font-size: var(--font-size-sm);
  font-weight: 600;
  background: var(--color-tint);
  border-radius: 999px;
}
/* Browsers with CSS scroll markers mark the section on screen; others
   show plain links, with no script either way. */
.section-nav-list {
  scroll-target-group: auto;
}
.section-nav-bar a:target-current {
  color: var(--color-accent-text);
  background: var(--color-accent);
}
.section-nav-rail a:target-current {
  color: var(--color-text);
  font-weight: 600;
}
.section-nav-rail {
  position: sticky;
  top: var(--space-5);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-divider);
}
.section-nav-title {
  margin: 0 0 var(--space-1);
  font-family: var(--font-serif);
  font-size: var(--font-size-lg);
  font-weight: 600;
}
.section-nav-rail .section-nav-list {
  flex-direction: column;
  gap: 0;
}
.section-nav-rail a {
  min-height: 40px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
.section-nav-rail a:hover {
  color: var(--color-link-hover);
}
.with-section-nav .section-nav-rail,
.with-section-nav .section-nav-bar .section-nav-title {
  display: none;
}
@media (max-width: 767px) {
  html:has(.with-section-nav) {
    scroll-padding-top: 64px;
  }
}
@media (min-width: 768px) {
  .with-section-nav .section-nav-bar {
    display: none;
  }
  .with-section-nav /* Browsers with CSS scroll markers mark the section on screen; others
   show plain links, with no script either way. */
.section-nav-list {
  scroll-target-group: auto;
}
.section-nav-bar a:target-current {
  color: var(--color-accent-text);
  background: var(--color-accent);
}
.section-nav-rail a:target-current {
  color: var(--color-text);
  font-weight: 600;
}
.section-nav-rail {
    display: block;
  }
  .with-section-nav .rail {
    align-self: stretch;
  }
}
`;
