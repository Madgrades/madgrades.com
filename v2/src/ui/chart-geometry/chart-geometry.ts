// Numbers written into chart markup. Charts are a few hundred pixels to
// about 1,000 wide, so a tenth of a view box unit or a hundredth of a
// percent is under a tenth of a pixel; more digits only add bytes.

/** An SVG coordinate in a chart's view box, to one decimal. */
export function coordinate(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/** A share from 0 to 1 as a CSS percentage, to two decimals. */
export function percent(share: number): string {
  return `${String(Math.round(share * 10000) / 100)}%`;
}

/** Grid lines across a view box `width` wide, at each height in `ys`, as one path. */
export function gridPath(ys: readonly number[], width: number): string {
  return ys.map((y) => `M0,${coordinate(y)}H${String(width)}`).join("");
}
