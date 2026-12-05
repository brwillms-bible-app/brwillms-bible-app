/** Screen-space helpers that keep map pins and labels from stacking on top of each other. */

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface LabelBox {
  width: number;
  height: number;
}

export interface LabelRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Visible pin dots are 16px; centers closer than this read as one stacked pin. */
export const PIN_MIN_DISTANCE = 26;
/** Half of the 44px `.map-pin` / `.map-region` tap target. Region chips must stay outside this. */
export const PIN_HIT_RADIUS = 22;
/** Default label sits this far below the pin center (MapLibre "top" anchor offset). */
export const LABEL_GAP = 10;

/**
 * Short on-map text for a place. Full official names stay in the pin popup and
 * the legend; this only drops site-type parentheses and a country name that
 * duplicates a region chip (e.g. "Egypt (Memphis)" → "Memphis").
 */
export function shortMapLabel(name: string): string {
  let text = name
    .replace(/\s*\((?:traditional(?: site)?|approximate(?: site)?|possible(?: site)?)(?:,[^)]*)?\)\s*/gi, " ")
    .replace(/\s*\([^)]*\b(?:traditional|approximate|possible)\s+site\b[^)]*\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wrapped = text.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (wrapped && /^(egypt|canaan)$/i.test(wrapped[1].trim())) {
    text = wrapped[2].trim();
  }
  if (text.includes(" / ") && text.length > 18) {
    text = text.split(" / ")[0]!.trim();
  }
  return text || name;
}

/** Short on-map text for a tappable region chip. The popup keeps the full name. */
export function shortRegionLabel(name: string): string {
  if (/^Hill Country of\s+/i.test(name)) return "Hill Country";
  return shortMapLabel(name);
}

/**
 * Spread pins whose centers are closer than `minDistance` around their cluster center.
 * Returns a pixel offset per point (0,0 when the pin is already clear).
 */
export function spreadPins(points: ScreenPoint[], minDistance = PIN_MIN_DISTANCE): [number, number][] {
  const offsets: [number, number][] = points.map(() => [0, 0]);
  const clusterOf = points.map((_, i) => i);
  const find = (i: number): number => (clusterOf[i] === i ? i : (clusterOf[i] = find(clusterOf[i])));
  // Cluster slightly under the target so rounding a finished spread never re-triggers it.
  const clusterBelow = minDistance - 1.5;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y) < clusterBelow) {
        clusterOf[find(j)] = find(i);
      }
    }
  }
  const groups = new Map<number, number[]>();
  points.forEach((_, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), i]);
  });
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const cx = members.reduce((sum, i) => sum + points[i].x, 0) / members.length;
    const cy = members.reduce((sum, i) => sum + points[i].y, 0) / members.length;
    const n = members.length;
    const target = minDistance + 2;
    const radius = n === 2 ? target / 2 : target / (2 * Math.sin(Math.PI / n));
    // Keep each pin on its own side of the cluster so the spread looks like the real layout.
    const angleOf = (i: number) => {
      const dx = points[i].x - cx;
      const dy = points[i].y - cy;
      return Math.hypot(dx, dy) < 0.5 ? i : Math.atan2(dy, dx);
    };
    const ordered = [...members].sort((a, b) => angleOf(a) - angleOf(b));
    const start = Math.hypot(points[ordered[0]].x - cx, points[ordered[0]].y - cy) < 0.5 ? -Math.PI / 2 : angleOf(ordered[0]);
    ordered.forEach((index, k) => {
      const angle = start + (2 * Math.PI * k) / n;
      const tx = cx + radius * Math.cos(angle);
      const ty = cy + radius * Math.sin(angle);
      offsets[index] = [Math.round(tx - points[index].x), Math.round(ty - points[index].y)];
    });
  }
  return offsets;
}

/** Repeat spreadPins until no pair is too close (spreading one cluster can crowd a neighbor). */
export function spreadPinsFully(points: ScreenPoint[], minDistance = PIN_MIN_DISTANCE, passes = 10): [number, number][] {
  const total: [number, number][] = points.map(() => [0, 0]);
  let current = points.map((p) => ({ ...p }));
  for (let pass = 0; pass < passes; pass++) {
    const step = spreadPins(current, minDistance);
    if (step.every(([dx, dy]) => dx === 0 && dy === 0)) break;
    current = current.map((p, i) => ({ x: p.x + step[i][0], y: p.y + step[i][1] }));
    step.forEach(([dx, dy], i) => {
      total[i] = [total[i][0] + dx, total[i][1] + dy];
    });
  }
  return total;
}

function overlaps(a: LabelRect, b: LabelRect, pad = 2): boolean {
  return a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
}

function inFrame(r: LabelRect, frame?: { width: number; height: number }, margin = 2): boolean {
  if (!frame) return true;
  return r.left >= margin && r.top >= margin && r.right <= frame.width - margin && r.bottom <= frame.height - margin;
}

/**
 * Place each label so it does not cover another label or another pin, and stays inside the map
 * frame when `frame` is given. Tries below, above, right, left and the diagonals, then further
 * rings around the pin. A label with no clear spot may still get a best-effort offset (names
 * stay visible); null is reserved for a label that cannot physically fit the frame. `pins` are
 * final pin centers. Offsets are from the pin center to the label's top-center.
 */
export function placeLabels(
  pins: ScreenPoint[],
  boxes: LabelBox[],
  gap = LABEL_GAP,
  frame?: { width: number; height: number },
  obstacles: LabelRect[] = [],
): ([number, number] | null)[] {
  const placed: LabelRect[] = [];
  const pinRects: LabelRect[] = pins.map((p) => ({ left: p.x - 8, top: p.y - 8, right: p.x + 8, bottom: p.y + 8 }));
  return pins.map((pin, i) => {
    const { width, height } = boxes[i];
    const side = width / 2 + 12;
    const candidates: [number, number][] = [
      [0, gap],
      [0, -(gap + height + 6)],
      [side, -height / 2],
      [-side, -height / 2],
      [side - 6, gap - 2],
      [-(side - 6), gap - 2],
      [side - 6, -(height + 8)],
      [-(side - 6), -(height + 8)],
    ];
    for (let step = 1; step <= 10; step++) {
      const dist = step * (height + 4);
      candidates.push(
        [0, gap + dist],
        [0, -(gap + height + dist)],
        [side + dist, -height / 2],
        [-(side + dist), -height / 2],
        [side + dist / 2, gap + dist / 2],
        [-(side + dist / 2), gap + dist / 2],
        [side + dist / 2, -(height + dist / 2)],
        [-(side + dist / 2), -(height + dist / 2)],
      );
    }
    const rectFor = ([dx, dy]: [number, number]): LabelRect => ({
      left: pin.x + dx - width / 2,
      top: pin.y + dy,
      right: pin.x + dx + width / 2,
      bottom: pin.y + dy + height,
    });
    const clear = (offset: [number, number], pad = 2, margin = 2) => {
      const r = rectFor(offset);
      return (
        inFrame(r, frame, margin) &&
        !placed.some((p) => overlaps(r, p, pad)) &&
        !obstacles.some((p) => overlaps(r, p, pad)) &&
        !pinRects.some((p, j) => j !== i && overlaps(r, p, 0))
      );
    };
    const choice = candidates.find((offset) => clear(offset)) ?? candidates.find((offset) => clear(offset, 0, 0));
    if (choice) {
      placed.push(rectFor(choice));
      return [Math.round(choice[0]), Math.round(choice[1])];
    }
    // Keep the label visible whenever it can physically fit the frame; a tight
    // placement is better than hiding the name (the pin aria-label still has the full name).
    if (frame && (width > frame.width - 2 || height > frame.height - 2)) return null;
    let best: [number, number] | null = null;
    let bestScore = Infinity;
    for (const offset of candidates) {
      const r = rectFor(offset);
      const outX = frame ? Math.max(0, 2 - r.left, r.right - (frame.width - 2)) : 0;
      const outY = frame ? Math.max(0, 2 - r.top, r.bottom - (frame.height - 2)) : 0;
      if (outX > width / 2 || outY > height / 2) continue;
      const pinHits = pinRects.reduce((n, p, j) => n + (j !== i && overlaps(r, p, 0) ? 1 : 0), 0);
      const labelHits = placed.reduce((n, p) => n + (overlaps(r, p, 0) ? 1 : 0), 0);
      const obstacleHits = obstacles.reduce((n, p) => n + (overlaps(r, p, 0) ? 1 : 0), 0);
      const score = pinHits * 80 + obstacleHits * 40 + labelHits * 20 + outX + outY + Math.hypot(offset[0], offset[1]) * 0.05;
      if (score < bestScore) {
        bestScore = score;
        best = offset;
      }
    }
    if (!best) return null;
    placed.push(rectFor(best));
    return [Math.round(best[0]), Math.round(best[1])];
  });
}

/**
 * Nudge large center-anchored boxes (region chips) so they do not cover pins, labels,
 * or each other, and stay inside the map frame when one is given. Always returns an
 * offset so the chip stays visible.
 */
export function placeCenteredBoxes(
  centers: ScreenPoint[],
  boxes: LabelBox[],
  obstacles: LabelRect[] = [],
  frame?: { width: number; height: number },
): [number, number][] {
  const placed: LabelRect[] = [];
  return centers.map((center, i) => {
    const { width, height } = boxes[i];
    const rectFor = (dx: number, dy: number): LabelRect => ({
      left: center.x + dx - width / 2,
      top: center.y + dy - height / 2,
      right: center.x + dx + width / 2,
      bottom: center.y + dy + height / 2,
    });
    const clear = (dx: number, dy: number) => {
      const r = rectFor(dx, dy);
      return inFrame(r, frame) && !obstacles.some((p) => overlaps(r, p, 4)) && !placed.some((p) => overlaps(r, p, 4));
    };
    const candidates: [number, number][] = [[0, 0]];
    for (let ring = 1; ring <= 14; ring++) {
      const d = ring * 14;
      const dirs: [number, number][] = [
        [0, -d],
        [0, d],
        [d, 0],
        [-d, 0],
        [d, -d],
        [-d, -d],
        [d, d],
        [-d, d],
        [Math.round(d / 2), -d],
        [-Math.round(d / 2), -d],
        [Math.round(d / 2), d],
        [-Math.round(d / 2), d],
        [d, -Math.round(d / 2)],
        [d, Math.round(d / 2)],
        [-d, -Math.round(d / 2)],
        [-d, Math.round(d / 2)],
      ];
      for (const dir of dirs) candidates.push(dir);
    }
    const choice = candidates.find(([dx, dy]) => clear(dx, dy)) ?? [0, 0];
    placed.push(rectFor(choice[0], choice[1]));
    return [Math.round(choice[0]), Math.round(choice[1])];
  });
}
