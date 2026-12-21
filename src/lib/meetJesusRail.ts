import scenesData from "@/data/scenes.json";

/** Query value that puts a scene page into the guided "Meet Jesus" rail. */
export const MEET_JESUS_RAIL = "meet-jesus";
export const MEET_JESUS_RAIL_QUERY = "rail";
/** Query value that carries the rail scene a visitor stepped away from, so the detour can offer the way back. */
export const MEET_JESUS_FROM_QUERY = "railFrom";
export const MEET_JESUS_INTRO_HREF = "/meet-jesus";

export interface MeetJesusStep {
  id: string;
  title: string;
  passage: string;
  image: string;
  /** Saved narrated scene recording (mono AAC .m4a). */
  audio: string;
  /** One plain, warm line for the rail and the Home painting strip. */
  line: string;
}

interface SceneRow {
  id: string;
  title: string;
  passage: string;
  image: string;
}

const ROWS = (scenesData as { scenes: SceneRow[] }).scenes;

/** The curated 7-scene order, in John. Titles and art come from scenes.json so they always match the scene page. */
const ORDER: { id: string; line: string }[] = [
  { id: "water-into-wine", line: "Jesus cares about ordinary needs and joys." },
  { id: "the-woman-at-the-well", line: "Jesus meets a lonely woman and offers living water." },
  { id: "feeding-the-five-thousand", line: "Jesus feeds a hungry crowd with a boy's small lunch." },
  { id: "the-good-shepherd", line: "Jesus calls Himself the good shepherd who knows His sheep." },
  { id: "jesus-washes-feet", line: "Jesus kneels and serves His friends." },
  { id: "the-crucifixion", line: "Jesus gives His life on the cross." },
  { id: "the-empty-tomb", line: "The tomb is empty: Jesus is alive." },
];

export const MEET_JESUS_STEPS: MeetJesusStep[] = ORDER.map(({ id, line }) => {
  const row = ROWS.find((scene) => scene.id === id);
  if (!row) throw new Error("Meet Jesus rail: missing scene " + id);
  return {
    id,
    title: row.title,
    passage: row.passage,
    image: row.image,
    audio: "/audio/john-scene-" + id + ".m4a",
    line,
  };
});

export const MEET_JESUS_TOTAL = MEET_JESUS_STEPS.length;

/** Scenes shown in the Home painting strip (visible without expanding "Browse all scenes"). All 7 Meet Jesus scenes, in the same order as MEET_JESUS_STEPS (Barry, Dec 19, 2026). */
export const HOME_PAINTING_STRIP_IDS = [
  "water-into-wine",
  "the-woman-at-the-well",
  "feeding-the-five-thousand",
  "the-good-shepherd",
  "jesus-washes-feet",
  "the-crucifixion",
  "the-empty-tomb",
];

export function homePaintingStrip(): SceneRow[] {
  return HOME_PAINTING_STRIP_IDS.map((id) => ROWS.find((scene) => scene.id === id)).filter(
    (scene): scene is SceneRow => Boolean(scene && scene.image),
  );
}

export const MEET_JESUS_INTRO_LINE = "Jesus is God coming close. Watch how He treats ordinary people.";

export function meetJesusIndex(sceneId: string): number {
  return MEET_JESUS_STEPS.findIndex((step) => step.id === sceneId);
}

export function railHref(sceneId: string, extra?: Record<string, string>): string {
  const params = new URLSearchParams({ [MEET_JESUS_RAIL_QUERY]: MEET_JESUS_RAIL, ...(extra ?? {}) });
  return "/scene/" + encodeURIComponent(sceneId) + "?" + params.toString();
}

export function firstRailHref(autoplay = false): string {
  return railHref(MEET_JESUS_STEPS[0].id, autoplay ? { play: "1" } : undefined);
}

export interface MeetJesusPosition {
  index: number;
  /** 1-based scene number. */
  number: number;
  total: number;
  step: MeetJesusStep;
  prev?: MeetJesusStep;
  next?: MeetJesusStep;
  isLast: boolean;
}

export function meetJesusPosition(sceneId: string): MeetJesusPosition | null {
  const index = meetJesusIndex(sceneId);
  if (index < 0) return null;
  return {
    index,
    number: index + 1,
    total: MEET_JESUS_TOTAL,
    step: MEET_JESUS_STEPS[index],
    prev: index > 0 ? MEET_JESUS_STEPS[index - 1] : undefined,
    next: index < MEET_JESUS_TOTAL - 1 ? MEET_JESUS_STEPS[index + 1] : undefined,
    isLast: index === MEET_JESUS_TOTAL - 1,
  };
}

export function isRailParam(value: string | string[] | undefined): boolean {
  return (Array.isArray(value) ? value[0] : value) === MEET_JESUS_RAIL;
}

export function scenePillLabel(number: number, total = MEET_JESUS_TOTAL): string {
  return "Scene " + number + " of " + total;
}

export function nextButtonLabel(next: MeetJesusStep): string {
  return "Next: " + next.title + " →";
}

export function upNextLabel(next: MeetJesusStep): string {
  return "Up next: " + next.title + " →";
}

export function backToRailLabel(number: number, total = MEET_JESUS_TOTAL): string {
  return "← Back to Meet Jesus · " + scenePillLabel(number, total);
}

function sceneIdFromHref(href: string): string | null {
  const m = /^\/scene\/([^/?#]+)/.exec(href);
  return m ? decodeURIComponent(m[1]) : null;
}

function addParam(href: string, key: string, value: string): string {
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const base = hashAt >= 0 ? href.slice(0, hashAt) : href;
  return base + (base.includes("?") ? "&" : "?") + key + "=" + encodeURIComponent(value) + hash;
}

/**
 * Keep a link clicked on rail scene `fromSceneId` on the rail:
 * - a link to another rail scene gets ?rail=meet-jesus;
 * - a link to any other scene, or a person profile, gets ?railFrom=<fromSceneId> so the page can offer
 *   "← Back to Meet Jesus · Scene n of 7".
 */
export function keepOnRail(href: string, fromSceneId: string): string {
  const path = href.split(/[?#]/)[0];
  if (path.startsWith("/scene/")) {
    const target = sceneIdFromHref(path);
    if (!target) return href;
    if (/[?&](rail|railFrom)=/.test(href)) return href;
    if (meetJesusIndex(target) >= 0) return addParam(href, MEET_JESUS_RAIL_QUERY, MEET_JESUS_RAIL);
    return addParam(href, MEET_JESUS_FROM_QUERY, fromSceneId);
  }
  if (path.startsWith("/person/")) {
    if (/[?&]railFrom=/.test(href)) return href;
    return addParam(href, MEET_JESUS_FROM_QUERY, fromSceneId);
  }
  return href;
}

/** Person profile opened from the rail: its Back link returns to the scene still in rail mode. */
export function personBackWithRail(backHref: string, railFrom: string | string[] | undefined): string {
  const from = Array.isArray(railFrom) ? railFrom[0] : railFrom;
  if (!from || meetJesusIndex(from) < 0) return backHref;
  if (!backHref.startsWith("/scene/")) return backHref;
  const hashAt = backHref.indexOf("#");
  const next = keepOnRail(hashAt >= 0 ? backHref.slice(0, hashAt) : backHref, from);
  return hashAt >= 0 ? next + backHref.slice(hashAt) : next;
}

/**
 * Scene links on a person profile opened from the Meet Jesus rail. A profile opened from a rail scene carries
 * ?rail=meet-jesus (React href, so client navigation keeps it); older links carried ?railFrom=<scene>.
 */
export function personSceneWithRail(
  href: string,
  rail: string | string[] | undefined,
  railFrom: string | string[] | undefined,
): string {
  const r = Array.isArray(rail) ? rail[0] : rail;
  if (r === MEET_JESUS_RAIL && href.startsWith("/scene/")) {
    const target = sceneIdFromHref(href.split(/[?#]/)[0]);
    if (target && meetJesusIndex(target) >= 0 && !/[?&](rail|railFrom)=/.test(href)) {
      const hashAt = href.indexOf("#");
      const base = hashAt >= 0 ? href.slice(0, hashAt) : href;
      return base + (base.includes("?") ? "&" : "?") + "rail=" + MEET_JESUS_RAIL + (hashAt >= 0 ? href.slice(hashAt) : "");
    }
  }
  return personBackWithRail(href, railFrom);
}

export function railFromValue(value: string | string[] | undefined): string | null {
  const from = Array.isArray(value) ? value[0] : value;
  return from && meetJesusIndex(from) >= 0 ? from : null;
}
