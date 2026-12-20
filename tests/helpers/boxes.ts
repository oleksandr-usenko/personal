/** An element's box on the page, as Playwright's `boundingBox()` gives it. */
export type Box = { x: number; y: number; width: number; height: number };

/** Whether two boxes share any area. Boxes that only touch at an edge don't overlap. */
export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Whether `inner` lies wholly inside `outer`, give or take half a pixel of layout rounding. */
export function inside(inner: Box, outer: Box): boolean {
  const slack = 0.5;
  return (
    inner.x >= outer.x - slack &&
    inner.y >= outer.y - slack &&
    inner.x + inner.width <= outer.x + outer.width + slack &&
    inner.y + inner.height <= outer.y + outer.height + slack
  );
}
