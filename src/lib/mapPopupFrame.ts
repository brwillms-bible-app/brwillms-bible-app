/** A rectangle in the same coordinate space (usually getBoundingClientRect). */
export interface FrameRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * How far to shift a popup so it stays fully inside the map frame.
 * If the popup is wider or taller than the frame, it is pinned to the top-left inset instead
 * of overflowing the opposite edge.
 */
export function popupShiftToFit(pop: FrameRect, frame: FrameRect, pad = 6): { dx: number; dy: number } {
  const frameLeft = frame.left + pad;
  const frameRight = frame.right - pad;
  const frameTop = frame.top + pad;
  const frameBottom = frame.bottom - pad;
  const width = pop.right - pop.left;
  const height = pop.bottom - pop.top;

  let dx = 0;
  let dy = 0;
  if (width >= frameRight - frameLeft) {
    dx = frameLeft - pop.left;
  } else {
    if (pop.left < frameLeft) dx = frameLeft - pop.left;
    else if (pop.right > frameRight) dx = frameRight - pop.right;
  }
  if (height >= frameBottom - frameTop) {
    dy = frameTop - pop.top;
  } else {
    if (pop.top < frameTop) dy = frameTop - pop.top;
    else if (pop.bottom > frameBottom) dy = frameBottom - pop.bottom;
  }
  return { dx, dy };
}
