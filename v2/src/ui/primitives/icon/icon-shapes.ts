// Each icon's shapes, drawn in a 24 by 24 view box. Strokes come from the
// `.icon` style; shapes that fill say so themselves.
import type { IconName } from "./icon-name.ts";

// The shapes islands draw are named on their own, so an island imports only
// those and not the whole table (islands/icon).

/** The "x". */
export const closeShape = '<path d="M6 6l12 12M18 6 6 18"/>';
export const chevronDownShape = '<path d="m6 9 6 6 6-6"/>';
export const searchShape =
  '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';
export const chartShape =
  '<path d="M3 3v18h18M8 17v-5M12 17V8M16 17v-8M20 17v-3"/>';
export const usersShape =
  '<circle cx="12" cy="8" r="3" fill="currentColor"/><circle cx="5" cy="10" r="2" fill="currentColor"/><circle cx="19" cy="10" r="2" fill="currentColor"/><path d="M6 20a6 6 0 0 1 12 0zM1 19a4 4 0 0 1 5-4M23 19a4 4 0 0 0-5-4" fill="currentColor"/>';
export const chevronLeftShape = '<path d="m15 6-6 6 6 6"/>';
export const chevronRightShape = '<path d="m9 6 6 6-6 6"/>';
export const checkShape = '<path d="m5 12 5 5 9-10"/>';
export const shareShape =
  '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>';
export const calendarShape =
  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>';
export const columnsShape =
  '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>';
export const cardsShape =
  '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/>';
export const awardShape =
  '<circle cx="12" cy="9" r="5"/><path d="M9 13.5 8 21l4-2 4 2-1-7.5"/>';
export const hashShape = '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>';
export const layersShape =
  '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>';
export const plusShape = '<path d="M12 5v14M5 12h14"/>';
export const bookmarkShape =
  '<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z"/>';
export const bookmarkFilledShape =
  '<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z" fill="currentColor"/>';
export const tagShape =
  '<path d="M12.5 3H5a2 2 0 0 0-2 2v7.5l8.3 8.3a2 2 0 0 0 2.8 0l6.7-6.7a2 2 0 0 0 0-2.8L12.5 3z"/><circle cx="7.5" cy="7.5" r="1.25" fill="currentColor" stroke="none"/>';
export const externalShape =
  '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>';

export const iconShapes: Readonly<Record<IconName, string>> = {
  search: searchShape,
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  monitor:
    '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  contrast:
    '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  external: externalShape,
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  branch:
    '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10M18 9c0 5-6 4-12 8"/>',
  "thumbs-up":
    '<path d="M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21H7" fill="currentColor"/>',
  "thumbs-down":
    '<path d="M17 14V3h4v11zM17 14l-4 8a3 3 0 0 1-3-3v-4H4a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.4 3H17" fill="currentColor"/>',
  database:
    '<ellipse cx="12" cy="5" rx="8" ry="3" fill="currentColor"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  chart: chartShape,
  users: usersShape,
  "caret-down": '<path d="M6 9h12l-6 7z" fill="currentColor" stroke="none"/>',
  "caret-up": '<path d="M6 15h12l-6-7z" fill="currentColor" stroke="none"/>',
  "chevron-left": chevronLeftShape,
  "chevron-right": chevronRightShape,
  "chevron-down": chevronDownShape,
  help: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01" stroke="var(--color-bg)"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4.5M12 8.25v.01"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  message: '<path d="M4 5h16v11H9l-5 4z" stroke-linejoin="round"/>',
  heart:
    '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke-linejoin="round"/>',
  check: checkShape,
  sliders:
    '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  close: closeShape,
  bookmark: bookmarkShape,
  "bookmark-filled": bookmarkFilledShape,
  plus: plusShape,
  tag: tagShape,
  swap: '<path d="m7 16-4-4 4-4"/><path d="M3 12h18"/><path d="m17 8 4 4-4 4"/>',
  share: shareShape,
  calendar: calendarShape,
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  flag: '<path d="M5 4v17"/><path d="M5 4h12l-2 4.5L17 13H5"/>',
  dots: '<circle cx="5" cy="16" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="8" r="2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="2" fill="currentColor" stroke="none"/>',
  table:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  columns: columnsShape,
  cards: cardsShape,
  award: awardShape,
  hash: hashShape,
  layers: layersShape,
};
