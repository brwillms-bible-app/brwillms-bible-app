import john from "@/data/scene-teaching/john.json";
import joshua from "@/data/scene-teaching/joshua.json";

/** Our own words (commentary), never Scripture. John is live. Joshua is wired and ready, but the book stays disabled until Barry approves a preview. */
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
  joshua: (joshua as { scenes: Record<string, SceneTeaching> }).scenes,
};

/** Books whose scenes show the new synopsis, "Why it matters", and recap sections. */
export const TEACHING_BOOKS = Object.keys(BY_BOOK);

export function sceneTeaching(bookSlug: string, sceneId: string): SceneTeaching | undefined {
  return BY_BOOK[bookSlug]?.[sceneId];
}
