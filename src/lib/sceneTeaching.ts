import { isGodOrLordPerson } from "@/lib/divinePeople";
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

import zephaniahTeaching from "@/data/scene-teaching/zephaniah.json";
import haggaiTeaching from "@/data/scene-teaching/haggai.json";
import zechariahTeaching from "@/data/scene-teaching/zechariah.json";
import malachiTeaching from "@/data/scene-teaching/malachi.json";
import romansTeaching from "@/data/scene-teaching/romans.json";
import corinthians1Teaching from "@/data/scene-teaching/1-corinthians.json";
import corinthians2Teaching from "@/data/scene-teaching/2-corinthians.json";
import galatiansTeaching from "@/data/scene-teaching/galatians.json";
import ephesiansTeaching from "@/data/scene-teaching/ephesians.json";
import philippiansTeaching from "@/data/scene-teaching/philippians.json";
import colossiansTeaching from "@/data/scene-teaching/colossians.json";
import thessalonians1Teaching from "@/data/scene-teaching/1-thessalonians.json";
import thessalonians2Teaching from "@/data/scene-teaching/2-thessalonians.json";
import timothy1Teaching from "@/data/scene-teaching/1-timothy.json";
import timothy2Teaching from "@/data/scene-teaching/2-timothy.json";
import titusTeaching from "@/data/scene-teaching/titus.json";
import philemonTeaching from "@/data/scene-teaching/philemon.json";
import hebrewsTeaching from "@/data/scene-teaching/hebrews.json";
import jamesTeaching from "@/data/scene-teaching/james.json";
import peter1Teaching from "@/data/scene-teaching/1-peter.json";
import peter2Teaching from "@/data/scene-teaching/2-peter.json";
import john1Teaching from "@/data/scene-teaching/1-john.json";
import john2Teaching from "@/data/scene-teaching/2-john.json";
import john3Teaching from "@/data/scene-teaching/3-john.json";
import judeTeaching from "@/data/scene-teaching/jude.json";
import revelationTeaching from "@/data/scene-teaching/revelation.json";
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
  "1-chronicles": (chronicles1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-kings": (kings1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-samuel": (samuel1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-chronicles": (chronicles2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-kings": (kings2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-samuel": (samuel2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "acts": (actsTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "amos": (amosTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "daniel": (danielTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "deuteronomy": (deuteronomyTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "ecclesiastes": (ecclesiastesTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "esther": (estherTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "exodus": (exodusTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "ezekiel": (ezekielTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "ezra": (ezraTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "genesis": (genesisTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "habakkuk": (habakkukTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "hosea": (hoseaTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "isaiah": (isaiahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "jeremiah": (jeremiahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "job": (jobTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "joel": (joelTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "john": (johnTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "jonah": (jonahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "joshua": (joshuaTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "judges": (judgesTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "lamentations": (lamentationsTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "leviticus": (leviticusTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "luke": (lukeTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "mark": (markTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "matthew": (matthewTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "micah": (micahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "nahum": (nahumTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "nehemiah": (nehemiahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "numbers": (numbersTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "obadiah": (obadiahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "proverbs": (proverbsTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "psalms": (psalmsTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "ruth": (ruthTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "song-of-solomon": (songOfSolomonTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "zephaniah": (zephaniahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "haggai": (haggaiTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "zechariah": (zechariahTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "malachi": (malachiTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "romans": (romansTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-corinthians": (corinthians1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-corinthians": (corinthians2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "galatians": (galatiansTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "ephesians": (ephesiansTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "philippians": (philippiansTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "colossians": (colossiansTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-thessalonians": (thessalonians1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-thessalonians": (thessalonians2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-timothy": (timothy1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-timothy": (timothy2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "titus": (titusTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "philemon": (philemonTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "hebrews": (hebrewsTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "james": (jamesTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-peter": (peter1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-peter": (peter2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "1-john": (john1Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "2-john": (john2Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "3-john": (john3Teaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "jude": (judeTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
  "revelation": (revelationTeaching as unknown as { scenes: Record<string, SceneTeaching> }).scenes,
};

/** Books whose scenes show the new synopsis, "Why it matters", and recap sections. */
export const TEACHING_BOOKS = Object.keys(BY_BOOK);

export function sceneTeaching(bookSlug: string, sceneId: string): SceneTeaching | undefined {
  const teaching = BY_BOOK[bookSlug]?.[sceneId];
  if (!teaching?.who) return teaching;
  const who = teaching.who.filter((name) => !isGodOrLordPerson(undefined, name));
  if (who.length === teaching.who.length) return teaching;
  return { ...teaching, who };
}
