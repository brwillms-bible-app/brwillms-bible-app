import genesisPrompts from "@/data/reflections/genesis.json";
import johnPrompts from "@/data/reflections/john.json";
import { scenesForBook } from "@/lib/cards";

/** Public scene URLs use the live site, not a preview alias. */
export const LIVE_SITE_ORIGIN = "https://brwillms-bible-app.vercel.app";

export const LOCAL_DATA_NOTICE = "Saved only on this device.";

export const REFLECTION_KEY_PREFIX = "pba.reflection.v1.";

export interface SceneReflectionPrompt {
  sceneId: string;
  passageRef: string;
  prompt: string;
}

export interface SavedReflection {
  sceneId: string;
  text: string;
  updatedAt: number;
}

const PROMPTS: SceneReflectionPrompt[] = [
  ...(genesisPrompts.prompts as SceneReflectionPrompt[]),
  ...(johnPrompts.prompts as SceneReflectionPrompt[]),
].map((item) => ({
  sceneId: item.sceneId,
  passageRef: item.passageRef,
  prompt: item.prompt,
}));

const PROMPT_BY_ID = new Map(PROMPTS.map((item) => [item.sceneId, item]));

export function isReflectionSceneId(sceneId: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(sceneId);
}

export function reflectionStorageKey(sceneId: string): string {
  return `${REFLECTION_KEY_PREFIX}${sceneId}`;
}

export function reflectionPromptFor(sceneId: string): SceneReflectionPrompt | undefined {
  return PROMPT_BY_ID.get(sceneId);
}

export function allReflectionPrompts(): SceneReflectionPrompt[] {
  return [...PROMPTS];
}

export function isReflectDemo(demo: string | null | undefined): boolean {
  return demo === "reflect";
}

export function isShareDemo(demo: string | null | undefined): boolean {
  return demo === "share";
}

/** Friendly invitation Barry can edit before sharing. */
export const DEFAULT_SHARE_STARTER = "I just sat with this story in Emmaus. Want to read it with me?";

export const SHARE_TITLE = "A reflection from Emmaus";

/** In-memory sample for ?demo=share on a Genesis 1–50 scene. Not written unless the reader saves. */
export const DEMO_SHARE_SAMPLE_TEXT = "God made the first people with such care. It felt like they were wanted.";

export function parseSavedReflection(sceneId: string, raw: unknown): SavedReflection | null {
  if (!isReflectionSceneId(sceneId)) return null;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!text) return null;
    return { sceneId, text, updatedAt: 0 };
  }
  if (!raw || typeof raw !== "object") return null;
  const record = raw as { text?: unknown; updatedAt?: unknown };
  if (typeof record.text !== "string") return null;
  const text = record.text.trim();
  if (!text) return null;
  const updatedAt = typeof record.updatedAt === "number" && Number.isFinite(record.updatedAt) ? record.updatedAt : 0;
  return { sceneId, text, updatedAt };
}

export function publicSceneUrl(sceneId: string): string {
  return `${LIVE_SITE_ORIGIN}/scene/${encodeURIComponent(sceneId)}`;
}

export function reflectionShareBody(options: {
  starter?: string;
  reflection?: string;
  passageRef?: string;
}): string {
  const starter = (options.starter ?? DEFAULT_SHARE_STARTER).trim();
  const reflection = (options.reflection ?? "").trim();
  const passage = (options.passageRef ?? "").trim();
  return [starter, reflection, passage].filter(Boolean).join("\n\n");
}

export function reflectionShareContent(
  saved: SavedReflection,
  prompt?: SceneReflectionPrompt,
  starter = DEFAULT_SHARE_STARTER,
): {
  title: string;
  text: string;
  url: string;
} {
  return {
    title: SHARE_TITLE,
    text: reflectionShareBody({
      starter,
      reflection: saved.text,
      passageRef: prompt?.passageRef,
    }),
    url: publicSceneUrl(saved.sceneId),
  };
}

/** Copy-text payload: the edited note plus the scene link. The reflection never goes in the URL. */
export function reflectionCopyText(share: { text: string; url: string }): string {
  const text = share.text.trim();
  return text ? `${text}\n\n${share.url}` : share.url;
}

export function shareUrlOmitsReflection(share: { url: string; text: string }): boolean {
  return !share.url.includes(share.text) && !share.text.split("\n").some((line) => line && share.url.includes(line) && line.length > 20);
}

export function reflectionSceneTitle(sceneId: string, bookId: string): string {
  return scenesForBook(bookId).find((scene) => scene.id === sceneId)?.title ?? sceneId;
}
