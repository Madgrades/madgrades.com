// The "x" control for islands, which can't use ui/close-button (Astro):
// the same sizes, glyph and stylesheet, so an island's "x" draws and hits
// like every other (docs/DESIGN.md, "Close, Clear and Reset"). It lives in
// the shared island runtime chunk, which can't carry a stylesheet without
// an extra request on every page, so each island that uses it imports
// ui/primitives/close-button/close-button.css itself.
import {
  closeGlyphSize,
  type CloseButtonSize,
} from "../../ui/primitives/close-button/close-button-size.ts";
import { iconShapes } from "../../ui/primitives/icon/icon-shapes.ts";

interface CloseButtonProps {
  readonly size: CloseButtonSize;
  /** What it does, such as "Clear search" or "Remove CHEM 103". */
  readonly label: string;
  readonly onClick: () => void;
  readonly className?: string | undefined;
  /** A tooltip, where the "x" alone may not say what closing does. */
  readonly title?: string | undefined;
}

export function CloseButton({
  size,
  label,
  onClick,
  className,
  title,
}: CloseButtonProps) {
  const glyph = closeGlyphSize[size];
  return (
    <button
      type="button"
      className={["close-button", `close-button-${size}`, className]
        .filter((name) => name !== undefined)
        .join(" ")}
      aria-label={label}
      title={title}
      onClick={onClick}
    >
      <svg
        className="icon"
        width={glyph}
        height={glyph}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: iconShapes.close }}
      />
    </button>
  );
}
