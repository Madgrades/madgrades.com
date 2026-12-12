/**
 * The "x" control's sizes (docs/DESIGN.md, "Close, Clear and Reset").
 * sheet: a banner's or sheet's close, 20px glyph in a 48px target.
 * field: clears one text field, 14px in 44px. chip: removes one chip,
 * 14px in a 34px-wide segment whose target reaches 44px tall.
 */
export type CloseButtonSize = "sheet" | "field" | "chip";

/** The glyph's size in pixels, by control size. */
export const closeGlyphSize: Readonly<Record<CloseButtonSize, number>> = {
  sheet: 20,
  field: 14,
  chip: 14,
};
