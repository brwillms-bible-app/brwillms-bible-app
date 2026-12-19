/** Scene links shown in a map pin popup. */
export type MapPinPopupScene = { id: string; title: string };

/** Whether a pin or region should open a popup in addition to revealing its name. */
export function mapPinHasPopupContent(opts: {
  note?: string;
  scenes?: MapPinPopupScene[];
  action?: unknown;
  inHistory?: readonly unknown[];
}): boolean {
  return (
    Boolean(opts.note) ||
    Boolean(opts.scenes && opts.scenes.length > 0) ||
    Boolean(opts.action) ||
    Boolean(opts.inHistory && opts.inHistory.length > 0)
  );
}

/**
 * Text nodes that may appear in a pin popup. The place name itself is never included,
 * so the revealed pin label is the only on-map copy of the name.
 */
export function mapPinPopupTexts(opts: {
  note?: string;
  scenes?: MapPinPopupScene[];
  actionLabel?: string;
}): string[] {
  const texts: string[] = [];
  if (opts.note) texts.push(opts.note);
  if (opts.scenes) {
    for (const scene of opts.scenes) texts.push(scene.title);
  }
  if (opts.actionLabel) texts.push(opts.actionLabel);
  return texts;
}

/** True when a popup text node is the place name (a second on-screen copy). Prose notes may mention the name. */
export function mapPopupDuplicatesPlaceName(placeName: string, popupTexts: string[]): boolean {
  const needle = placeName.trim().toLowerCase();
  if (!needle) return false;
  return popupTexts.some((text) => text.trim().toLowerCase() === needle);
}
