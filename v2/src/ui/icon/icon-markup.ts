import { attr, Markup, markup } from "../markup/markup.ts";
import type { IconName } from "../primitives/icon/icon-name.ts";
import { iconShapes } from "../primitives/icon/icon-shapes.ts";

/**
 * A line icon as inline SVG: decorative (hidden from assistive technology)
 * unless given a label. `Icon` renders it, and rows built as one string
 * (`ui/markup`) put it in directly.
 */
export function iconMarkup(name: IconName, size = 16, label?: string): Markup {
  const a11y =
    label === undefined
      ? attr("aria-hidden", "true")
      : markup`${attr("role", "img")}${attr("aria-label", label)}`;
  return markup`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24"${a11y}>${new Markup(iconShapes[name])}</svg>`;
}

/**
 * Icons that rows repeat by the hundred, such as each term's report link (240
 * on a course page). The page layout defines each once as a symbol
 * (`iconSpriteMarkup`) and rows draw it by reference (`iconUseMarkup`), so a
 * row carries a `<use>` instead of the shapes.
 */
export const spriteIconNames = ["flag"] as const satisfies readonly IconName[];
export type SpriteIconName = (typeof spriteIconNames)[number];

const symbolId = (name: SpriteIconName) => `icon-${name}`;

/** The sprite's symbols, in an SVG that is not drawn (`hidden` does not hide SVG). */
export function iconSpriteMarkup(): Markup {
  return markup`<svg style="display:none">${spriteIconNames.map(
    (name) =>
      markup`<symbol id="${symbolId(name)}" viewBox="0 0 24 24">${new Markup(iconShapes[name])}</symbol>`,
  )}</svg>`;
}

/** A decorative sprite icon: what `iconMarkup` draws, by reference. */
export function iconUseMarkup(name: SpriteIconName, size: number): Markup {
  return markup`<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="#${symbolId(name)}"/></svg>`;
}
