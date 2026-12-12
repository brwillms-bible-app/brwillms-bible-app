/**
 * How much of a map card (the pin popup) sits on top of name pills and pins.
 * Pure geometry, so it can be tested without a browser. The card must not hide a NEIGHBORING place's name,
 * and it must not hide its OWN pin or name pill either (that was the Bethlehem bug at desktop widths:
 * the card opened below the pin and covered the pin's own name pill).
 */
export interface CoverRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface CoverTarget {
  rect: CoverRect;
  /** True for the pill or pin of the place whose card is open. */
  own: boolean;
}

function overlapArea(card: CoverRect, r: CoverRect): number {
  if (r.right - r.left === 0 || r.bottom - r.top === 0) return 0;
  const w = Math.min(card.right, r.right) - Math.max(card.left, r.left);
  const h = Math.min(card.bottom, r.bottom) - Math.max(card.top, r.top);
  return w > 1 && h > 1 ? w * h : 0;
}

/** others: area over neighboring pills. own: area over the open place's own pill and pin. score weights own coverage 4x. */
export function cardCoverage(card: CoverRect, targets: readonly CoverTarget[]): { others: number; own: number; score: number } {
  let others = 0;
  let own = 0;
  for (const t of targets) {
    const a = overlapArea(card, t.rect);
    if (t.own) own += a;
    else others += a;
  }
  return { others, own, score: others + own * 4 };
}

/** A card needs a better side whenever it hides anything: a neighbor's name, or its own pin or name. */
export function cardNeedsBetterSide(coverage: { score: number }): boolean {
  return coverage.score > 0;
}
