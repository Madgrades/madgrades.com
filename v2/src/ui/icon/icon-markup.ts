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
