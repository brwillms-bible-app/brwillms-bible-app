import john from "@/data/scene-teaching/john.json";

/** Our own words (commentary), never Scripture. Shown only for books Barry has approved (John first). */
export interface SceneTeaching {
  synopsis: string;
  whyItMatters: string;
  who: string[];
  where: string[];
  places: string[];
  when: string;
  what: string;
  why: string;
  how: string;
}

const BY_BOOK: Record<string, Record<string, SceneTeaching>> = {
  john: (john as { scenes: Record<string, SceneTeaching> }).scenes,
};

/** Books whose scenes show the new synopsis, "Why it matters", and recap sections. */
export const TEACHING_BOOKS = Object.keys(BY_BOOK);

export function sceneTeaching(bookSlug: string, sceneId: string): SceneTeaching | undefined {
  return BY_BOOK[bookSlug]?.[sceneId];
}
