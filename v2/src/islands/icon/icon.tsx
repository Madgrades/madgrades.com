// An icon for islands, which can't use ui/icon (Astro): the same 24 by 24
// grid, `.icon` class and 2px round strokes, so an island's icons draw like
// every other. The stroke attributes are written in kebab case: Preact
// writes `strokeWidth` on the client unchanged, and the browser ignores it.
// They are set here rather than left to ui/icon's global rule so the icon
// draws in Storybook and anywhere that rule isn't loaded. Each island passes the named shape it draws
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
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: shape }}
    />
  );
}
