import type { BookSceneEntry, TimelinePeriod } from "@/lib/books";

export type JourneyPinKind = "day-one" | "creation-glow" | "path";

export interface EraTickRange {
  id: string;
  label: string;
  /** 1-based scene.order of the first pin in this tick. */
  start: number;
  /** 1-based scene.order of the last pin in this tick (inclusive). */
  end: number;
}

/** Day One is the night-sky opening scene; other Genesis 1 creation scenes glow; Eden onward uses path pins. */
export function journeyPinKind(scene: Pick<BookSceneEntry, "id" | "palette">): JourneyPinKind {
  if (scene.palette === "night" || scene.id === "creation-light") return "day-one";
  if (scene.id.startsWith("creation-") && scene.id !== "creation-people") return "creation-glow";
  return "path";
}

/** Group consecutive scenes by timeline period so era ticks can span their pins. */
export function eraTickRanges(
  scenes: BookSceneEntry[],
  periods: TimelinePeriod[],
): EraTickRange[] {
  const periodById = new Map(periods.map((p) => [p.id, p]));
  const ranges: EraTickRange[] = [];
  for (const scene of scenes) {
    const prev = ranges[ranges.length - 1];
    if (prev && prev.id === scene.timelineId) {
      prev.end = scene.order;
      continue;
    }
    const period = periodById.get(scene.timelineId);
    ranges.push({
      id: scene.timelineId,
      label: period?.label ?? scene.era,
      start: scene.order,
      end: scene.order,
    });
  }
  return ranges;
}
