/**
 * Leader (connector) lines from a map pin dot to its name pill when the pill has been
 * moved away from the pin to avoid collisions (placeLabels). Pure screen-space geometry
 * so it can be unit tested without MapLibre.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ConnectorLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Radius of the visible 16px pin dot. Lines start just outside its white ring. */
export const PIN_DOT_RADIUS = 8;
/** Extra pixels past the dot edge before the line starts (clears the white ring and shadow). */
export const PIN_EDGE_PAD = 2;
/** Lines stop this far short of the pill border so they read as pointing at it, not crossing it. */
export const PILL_EDGE_PAD = 1;
/**
 * Draw a connector only when the gap between the dot edge and the nearest pill edge is
 * larger than this. A pill in its default spot just below (or right beside) its pin reads
 * as belonging to it already, so a line there would only add clutter.
 * Measured on rendered maps (Dec 20, 2026): default placements leave a 42-62px gap between
 * the dot edge and the visible pill (the pill sits inside a 44px tap box); pills pushed to a
 * further ring leave 100px or more. 80px sits between the two.
 */
export const CONNECTOR_MIN_GAP = 16;

/** Closest point on (or inside) a rectangle to a point. */
export function nearestPointOnRect(p: Point, r: Rect): Point {
  return {
    x: Math.min(Math.max(p.x, r.left), r.right),
    y: Math.min(Math.max(p.y, r.top), r.bottom),
  };
}

/** Gap in pixels between the edge of the pin dot and the nearest edge of the pill (0 if overlapping). */
export function pillGap(pin: Point, pill: Rect, pinRadius = PIN_DOT_RADIUS): number {
  const t = nearestPointOnRect(pin, pill);
  return Math.max(0, Math.hypot(t.x - pin.x, t.y - pin.y) - pinRadius);
}

/**
 * Connector from the pin dot's edge to the nearest point on the pill's border.
 * Returns null when the pill is close enough to its pin (gap <= minGap), overlaps it,
 * or the geometry is degenerate.
 */
export function labelConnector(
  pin: Point,
  pill: Rect,
  options: { minGap?: number; pinRadius?: number } = {},
): ConnectorLine | null {
  const pinRadius = options.pinRadius ?? PIN_DOT_RADIUS;
  const minGap = options.minGap ?? CONNECTOR_MIN_GAP;
  if (![pin.x, pin.y, pill.left, pill.top, pill.right, pill.bottom].every(Number.isFinite)) return null;
  if (pill.right <= pill.left || pill.bottom <= pill.top) return null;
  const target = nearestPointOnRect(pin, pill);
  const dx = target.x - pin.x;
  const dy = target.y - pin.y;
  const dist = Math.hypot(dx, dy);
  // Pin center inside the pill: nothing sensible to draw.
  if (dist === 0) return null;
  if (dist - pinRadius <= minGap) return null;
  const ux = dx / dist;
  const uy = dy / dist;
  const start = pinRadius + PIN_EDGE_PAD;
  const end = dist - PILL_EDGE_PAD;
  if (end - start < 3) return null;
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    x1: round(pin.x + ux * start),
    y1: round(pin.y + uy * start),
    x2: round(pin.x + ux * end),
    y2: round(pin.y + uy * end),
  };
}
