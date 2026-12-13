// An icon for islands, which can't use ui/icon (Astro): the same 24 by 24
// grid and the `.icon` class, whose global rule in ui/icon sets the 2px
// round strokes, so an island's icons draw like every other. (Stroke
// attributes written in JSX as `strokeWidth` reach the DOM unchanged and
// the browser ignores them.) Each island passes the named shape it draws
// from ui/primitives' table, such as `chevronDownShape`, so only the shapes
// islands use reach the browser. Filled shapes fill themselves.
interface IconProps {
  /** A shape from ui/primitives/icon/icon-shapes.ts. */
  readonly shape: string;
  readonly size: number;
  readonly className?: string | undefined;
}

export function Icon({ shape, size, className }: IconProps) {
  return (
    <svg
      className={className === undefined ? "icon" : `icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: shape }}
    />
  );
}
