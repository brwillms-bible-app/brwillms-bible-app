import { albumCardCounts } from "@/lib/cards";
import type { ContinueKind } from "@/lib/continueProgress";
import type { ListeningSummary } from "@/lib/listeningProgress";
import { SCOPE_LABEL, V1_SCENE_IDS } from "@/lib/v1Scope";

export type DayPart = "morning" | "afternoon" | "evening" | "night";

export function dayPartForHour(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

export function salutation(part: DayPart | null): string {
  switch (part) {
    case "morning":
      return "Good morning";
    case "afternoon":
      return "Good afternoon";
    case "evening":
      return "Good evening";
    case "night":
      return "Peace to you tonight";
    default:
      return "Welcome";
  }
}

export interface Greeting {
  eyebrow: string;
  headline: string;
  body: string;
}

/**
 * What the dashboard says first, based on where the reader is:
 * new (start at Day One), mid-scene (continue it), between scenes (up next), or done (celebrate, then quiz).
 * `part` is null on the server so the first render never depends on the clock.
 */
export function greetingFor(input: {
  kind: ContinueKind;
  title: string | null;
  scenesDone: number;
  scenesTotal: number;
  part: DayPart | null;
}): Greeting {
  const hello = salutation(input.part);
  const title = input.title ?? "the next scene";
  switch (input.kind) {
    case "start":
      return {
        eyebrow: hello,
        headline: "Welcome to Emmaus",
        body: "New here? Start at Day One, where God speaks and light shines into the darkness.",
      };
    case "continue":
      return {
        eyebrow: hello,
        headline: "Welcome back",
        body: `Pick up where you left off in ${title}.`,
      };
    case "up-next": {
      const left = input.scenesTotal - input.scenesDone;
      return {
        eyebrow: hello,
        headline: "Welcome back",
        body: `${input.scenesDone} of ${input.scenesTotal} scenes finished, ${left} to go. Up next: ${title}.`,
      };
    }
    case "finished":
      return {
        eyebrow: `${hello} · Well done`,
        headline: `You finished ${SCOPE_LABEL}`,
        body: "Every scene and card is yours. See what you remember with a quiz, or revisit a favorite scene.",
      };
  }
}

export interface DashboardStats {
  scenesDone: number;
  scenesTotal: number;
  cardsEarned: number;
  cardsTotal: number;
  scenesHeard: number;
  minutesListened: number;
  /** True when some narration played but under half a minute in total. */
  listenedUnderAMinute: boolean;
  chaptersRead: number;
  planDaysDone: number;
  planDaysTotal: number;
  planActive: boolean;
}

export function dashboardStats(input: {
  completedSceneIds: readonly string[];
  listening: ListeningSummary;
  plan?: { planActive?: boolean; planDaysDone?: number; planDaysTotal?: number; chaptersRead?: number } | null;
}): DashboardStats {
  const v1 = new Set<string>(V1_SCENE_IDS);
  const done = new Set(input.completedSceneIds.filter((id) => v1.has(id)));
  const counts = albumCardCounts(input.completedSceneIds);
  const plan = input.plan ?? {};
  return {
    scenesDone: done.size,
    scenesTotal: V1_SCENE_IDS.length,
    cardsEarned: counts.earned,
    cardsTotal: counts.total,
    scenesHeard: input.listening.scenesHeard,
    minutesListened: input.listening.minutes,
    listenedUnderAMinute: input.listening.totalSeconds > 0 && input.listening.minutes === 0,
    chaptersRead: plan.chaptersRead ?? 0,
    planDaysDone: plan.planDaysDone ?? 0,
    planDaysTotal: plan.planDaysTotal ?? 0,
    planActive: Boolean(plan.planActive),
  };
}

export function hasDashboardProgress(stats: DashboardStats): boolean {
  return (
    stats.scenesDone > 0 ||
    stats.cardsEarned > 0 ||
    stats.minutesListened > 0 ||
    stats.listenedUnderAMinute ||
    stats.chaptersRead > 0 ||
    stats.planDaysDone > 0
  );
}

export function minutesLabel(stats: Pick<DashboardStats, "minutesListened" | "listenedUnderAMinute">): string {
  if (stats.listenedUnderAMinute) return "<1 min";
  return `${stats.minutesListened} min`;
}

/** Event the dashboard fires to open the header Settings panel. */

export { OPEN_SETTINGS_EVENT } from "@/lib/settingsEvents";
