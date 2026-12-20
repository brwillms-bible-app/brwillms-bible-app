import chronicles1Teaching from "@/data/scene-teaching/1-chronicles.json";
import kings1Teaching from "@/data/scene-teaching/1-kings.json";
import samuel1Teaching from "@/data/scene-teaching/1-samuel.json";
import chronicles2Teaching from "@/data/scene-teaching/2-chronicles.json";
import kings2Teaching from "@/data/scene-teaching/2-kings.json";
import samuel2Teaching from "@/data/scene-teaching/2-samuel.json";
import actsTeaching from "@/data/scene-teaching/acts.json";
import amosTeaching from "@/data/scene-teaching/amos.json";
import danielTeaching from "@/data/scene-teaching/daniel.json";
import deuteronomyTeaching from "@/data/scene-teaching/deuteronomy.json";
import ecclesiastesTeaching from "@/data/scene-teaching/ecclesiastes.json";
import estherTeaching from "@/data/scene-teaching/esther.json";
import exodusTeaching from "@/data/scene-teaching/exodus.json";
import ezekielTeaching from "@/data/scene-teaching/ezekiel.json";
import ezraTeaching from "@/data/scene-teaching/ezra.json";
import genesisTeaching from "@/data/scene-teaching/genesis.json";
import habakkukTeaching from "@/data/scene-teaching/habakkuk.json";
import hoseaTeaching from "@/data/scene-teaching/hosea.json";
import isaiahTeaching from "@/data/scene-teaching/isaiah.json";
import jeremiahTeaching from "@/data/scene-teaching/jeremiah.json";
import jobTeaching from "@/data/scene-teaching/job.json";
import joelTeaching from "@/data/scene-teaching/joel.json";
import johnTeaching from "@/data/scene-teaching/john.json";
import jonahTeaching from "@/data/scene-teaching/jonah.json";
import joshuaTeaching from "@/data/scene-teaching/joshua.json";
import judgesTeaching from "@/data/scene-teaching/judges.json";
import lamentationsTeaching from "@/data/scene-teaching/lamentations.json";
import leviticusTeaching from "@/data/scene-teaching/leviticus.json";
import lukeTeaching from "@/data/scene-teaching/luke.json";
import markTeaching from "@/data/scene-teaching/mark.json";
import matthewTeaching from "@/data/scene-teaching/matthew.json";
import micahTeaching from "@/data/scene-teaching/micah.json";
import nahumTeaching from "@/data/scene-teaching/nahum.json";
import nehemiahTeaching from "@/data/scene-teaching/nehemiah.json";
import numbersTeaching from "@/data/scene-teaching/numbers.json";
import obadiahTeaching from "@/data/scene-teaching/obadiah.json";
import proverbsTeaching from "@/data/scene-teaching/proverbs.json";
import psalmsTeaching from "@/data/scene-teaching/psalms.json";
import ruthTeaching from "@/data/scene-teaching/ruth.json";
import songOfSolomonTeaching from "@/data/scene-teaching/song-of-solomon.json";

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
  "1-chronicles": (chronicles1Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-kings": (kings1Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-samuel": (samuel1Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-chronicles": (chronicles2Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-kings": (kings2Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-samuel": (samuel2Teaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "acts": (actsTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "amos": (amosTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "daniel": (danielTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "deuteronomy": (deuteronomyTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "ecclesiastes": (ecclesiastesTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "esther": (estherTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "exodus": (exodusTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "ezekiel": (ezekielTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "ezra": (ezraTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "genesis": (genesisTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "habakkuk": (habakkukTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "hosea": (hoseaTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "isaiah": (isaiahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "jeremiah": (jeremiahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "job": (jobTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "joel": (joelTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "john": (johnTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "jonah": (jonahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "joshua": (joshuaTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "judges": (judgesTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "lamentations": (lamentationsTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "leviticus": (leviticusTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "luke": (lukeTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "mark": (markTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "matthew": (matthewTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "micah": (micahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "nahum": (nahumTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "nehemiah": (nehemiahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "numbers": (numbersTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "obadiah": (obadiahTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "proverbs": (proverbsTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "psalms": (psalmsTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "ruth": (ruthTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
  "song-of-solomon": (songOfSolomonTeaching as { scenes: Record<string, SceneTeaching> }).scenes,
};

/** Books whose scenes show the new synopsis, "Why it matters", and recap sections. */
export const TEACHING_BOOKS = Object.keys(BY_BOOK);

export function sceneTeaching(bookSlug: string, sceneId: string): SceneTeaching | undefined {
  return BY_BOOK[bookSlug]?.[sceneId];
}
