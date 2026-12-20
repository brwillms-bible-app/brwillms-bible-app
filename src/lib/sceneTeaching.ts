import john from "@/data/scene-teaching/john.json";
import genesis from "@/data/scene-teaching/genesis.json";
import matthew from "@/data/scene-teaching/matthew.json";
import luke from "@/data/scene-teaching/luke.json";
import acts from "@/data/scene-teaching/acts.json";
import exodus from "@/data/scene-teaching/exodus.json";
import leviticus from "@/data/scene-teaching/leviticus.json";
import numbers from "@/data/scene-teaching/numbers.json";
import deuteronomy from "@/data/scene-teaching/deuteronomy.json";
import ruth from "@/data/scene-teaching/ruth.json";
import joshua from "@/data/scene-teaching/joshua.json";
import firstKings from "@/data/scene-teaching/1-kings.json";
import secondKings from "@/data/scene-teaching/2-kings.json";
import secondSamuel from "@/data/scene-teaching/2-samuel.json";
import firstSamuel from "@/data/scene-teaching/1-samuel.json";
import judges from "@/data/scene-teaching/judges.json";
import secondChronicles from "@/data/scene-teaching/2-chronicles.json";

/** Our own words (commentary), never Scripture. Generated for OT books by scripts/books/build-teaching.py. */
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
  genesis: (genesis as { scenes: Record<string, SceneTeaching> }).scenes,
  matthew: (matthew as { scenes: Record<string, SceneTeaching> }).scenes,
  luke: (luke as { scenes: Record<string, SceneTeaching> }).scenes,
  acts: (acts as { scenes: Record<string, SceneTeaching> }).scenes,
  exodus: (exodus as { scenes: Record<string, SceneTeaching> }).scenes,
  leviticus: (leviticus as { scenes: Record<string, SceneTeaching> }).scenes,
  numbers: (numbers as { scenes: Record<string, SceneTeaching> }).scenes,
  deuteronomy: (deuteronomy as { scenes: Record<string, SceneTeaching> }).scenes,
  ruth: (ruth as { scenes: Record<string, SceneTeaching> }).scenes,
  joshua: (joshua as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-kings": (firstKings as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-kings": (secondKings as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-samuel": (secondSamuel as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-samuel": (firstSamuel as { scenes: Record<string, SceneTeaching> }).scenes,
  "judges": (judges as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-chronicles": (secondChronicles as { scenes: Record<string, SceneTeaching> }).scenes,
};

/** Books whose scenes show the new synopsis, "Why it matters", and recap sections. */
export const TEACHING_BOOKS = Object.keys(BY_BOOK);

export function sceneTeaching(bookSlug: string, sceneId: string): SceneTeaching | undefined {
  return BY_BOOK[bookSlug]?.[sceneId];
}
