/**
 * Scroll math for the fixed-viewport chapter reader, where the text scrolls inside a container
 * (.reader-scroll) and the window never scrolls. Pure functions so they can be unit tested.
 */

/** scrollTop that puts an element's top `margin` px below the top of its scroll container. */
export function containerScrollTopFor(input: {
  containerTop: number;
  containerScrollTop: number;
  elementTop: number;
  margin?: number;
  max?: number;
}): number {
  const margin = input.margin ?? 0;
  const raw = input.containerScrollTop + (input.elementTop - input.containerTop) - margin;
  const clamped = Math.max(0, raw);
  return input.max != null ? Math.min(clamped, Math.max(0, input.max)) : clamped;
}

/** The verse nearest a point a little below the top of the reading box (what the reader is "at"). */
export function pickVisibleVerse(
  rows: ReadonlyArray<{ verse: number; top: number; bottom: number }>,
  box: { top: number; bottom: number },
): number | undefined {
  const height = Math.max(0, box.bottom - box.top);
  const target = box.top + Math.min(120, Math.max(32, height * 0.2));
  let best: { verse: number; dist: number } | undefined;
  for (const row of rows) {
    if (!Number.isInteger(row.verse) || row.verse < 1) continue;
    if (row.bottom < box.top || row.top > box.bottom) continue;
    const dist = Math.abs(row.top - target);
    if (!best || dist < best.dist) best = { verse: row.verse, dist };
  }
  return best?.verse;
}

/** True when a bar's box is fully inside the viewport (used by the "bar never leaves the screen" checks). */
export function boxInViewport(box: { top: number; bottom: number; left: number; right: number }, vw: number, vh: number): boolean {
  return box.top >= 0 && box.left >= 0 && box.bottom <= vh && box.right <= vw && box.bottom > box.top;
}
