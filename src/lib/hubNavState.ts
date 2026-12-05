export const HUB_ACTIVATION_RATIO = 0.3;
export const HUB_HYSTERESIS_PX = 32;
export const HUB_HIDE_MIN_DELTA_PX = 12;
export const HUB_HIDE_AFTER_Y = 80;

export interface HubSectionPos {
  id: string;
  /** Viewport-relative top of the section (getBoundingClientRect().top). */
  top: number;
}

/** Viewport Y of the activation line (30% down, or just below a sticky header offset). */
export function hubActivationLineY(viewportHeight: number, headerOffset = 0): number {
  return headerOffset + Math.max(0, viewportHeight - headerOffset) * HUB_ACTIVATION_RATIO;
}

/**
 * Single source of truth for the Genesis hub section highlight.
 * Active = the last section whose top is at or above the activation line.
 * Hysteresis keeps the current section until the line clearly crosses (~32px).
 * If every section is still below the line (hero still filling the band), the first
 * section stays active. Exactly one id is always returned when sections exist.
 */
export function activeHubSectionId(input: {
  sections: readonly HubSectionPos[];
  lineY: number;
  currentId?: string | null;
  hysteresisPx?: number;
}): string | null {
  const sections = input.sections;
  if (sections.length === 0) return null;
  const hysteresis = input.hysteresisPx ?? HUB_HYSTERESIS_PX;
  let rawIndex = 0;
  for (let i = 0; i < sections.length; i++) {
    if (sections[i].top <= input.lineY) rawIndex = i;
  }
  // If nothing has reached the line yet, stay on the first section.
  if (sections[0].top > input.lineY) rawIndex = 0;

  const currentIndex = input.currentId ? sections.findIndex((s) => s.id === input.currentId) : -1;
  if (currentIndex < 0 || currentIndex === rawIndex) return sections[rawIndex].id;

  if (rawIndex > currentIndex) {
    // Scrolling down: switch only once the new section is clearly above the line.
    if (sections[rawIndex].top <= input.lineY - hysteresis) return sections[rawIndex].id;
    return sections[currentIndex].id;
  }

  // Scrolling up: switch only once the current section has clearly dropped below the line.
  if (sections[currentIndex].top >= input.lineY + hysteresis) return sections[rawIndex].id;
  return sections[currentIndex].id;
}

/** Sections whose tops fall within this many pixels are treated as one visual row. */
export const HUB_SECTION_ROW_PX = 40;

/**
 * Like activeHubSectionId, but when Cards / Map / Notes share a row (Overview
 * extras on a wide screen), keep the current highlight if it is in that row,
 * otherwise pick the first section in the row. That way a mode switch mid-scroll
 * stays on the section the reader is looking at, not the last tile in the row.
 */
export function resolveHubSectionId(input: {
  sections: readonly HubSectionPos[];
  lineY: number;
  currentId?: string | null;
  hysteresisPx?: number;
  rowPx?: number;
}): string | null {
  const next = activeHubSectionId(input);
  if (!next) return null;
  const rowPx = input.rowPx ?? HUB_SECTION_ROW_PX;
  const nxt = input.sections.find((s) => s.id === next);
  if (!nxt) return next;
  const cluster = input.sections.filter((s) => Math.abs(s.top - nxt.top) <= rowPx);
  if (cluster.length <= 1) return next;
  if (input.currentId && cluster.some((s) => s.id === input.currentId)) return input.currentId;
  return cluster[0].id;
}

/**
 * Hide-on-scroll-down / show-on-scroll-up with a minimum delta so tiny jitters
 * do not toggle the bar. Direction persists until the reader moves at least
 * `minDelta` in the other direction (sub-threshold moves do not update lastY).
 * Reduced-motion: the bar stays visible.
 */
export function hubNavHiddenAfterScroll(input: {
  y: number;
  lastY: number;
  hidden: boolean;
  reducedMotion: boolean;
  minDelta?: number;
  hideAfterY?: number;
}): { hidden: boolean; lastY: number } {
  if (input.reducedMotion) return { hidden: false, lastY: input.y };
  const minDelta = input.minDelta ?? HUB_HIDE_MIN_DELTA_PX;
  const hideAfterY = input.hideAfterY ?? HUB_HIDE_AFTER_Y;
  const delta = input.y - input.lastY;
  if (Math.abs(delta) < minDelta) return { hidden: input.hidden, lastY: input.lastY };
  const hidden = delta > 0 && input.y > hideAfterY;
  return { hidden, lastY: input.y };
}
