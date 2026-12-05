import "server-only";
import fs from "node:fs";
import path from "node:path";
import { BOOKS, findBook } from "@/lib/bible/books";
import { bsbBookChapter, type BsbVerse } from "@/lib/scripture/bsbGenesis";

type ChapterMap = Map<string, Map<number, BsbVerse[]>>;

let cache: ChapterMap | null = null;

export const OFFICIAL_BSB_SOURCE_URL = "https://bereanbible.com/bsb.txt";
export const OFFICIAL_BSB_FILE = "data/bsb-official.txt";

function parseOfficialBsb(text: string): ChapterMap {
  const map: ChapterMap = new Map();
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const ref = line.slice(0, tab).trim();
    const verseText = line.slice(tab + 1).replace(/\t/g, " ");
    const match = /^(.+?)\s+(\d+):(\d+)$/.exec(ref);
    if (!match) continue;
    const book = findBook(match[1]);
    if (!book) continue;
    const chapter = Number(match[2]);
    const verse = Number(match[3]);
    if (!map.has(book.name)) map.set(book.name, new Map());
    const chapters = map.get(book.name)!;
    if (!chapters.has(chapter)) chapters.set(chapter, []);
    chapters.get(chapter)!.push({ verse, text: verseText.replace(/\s+$/u, "") });
  }
  return map;
}

function loadOfficialMap(): ChapterMap {
  if (cache) return cache;
  const filePath = path.join(process.cwd(), OFFICIAL_BSB_FILE);
  const text = fs.readFileSync(filePath, "utf8");
  cache = parseOfficialBsb(text);
  return cache;
}

/** Official BSB verses for any book and chapter. Prefers already-bundled packs when present. Never alters the text. */
export function officialBsbChapter(bookName: string, chapter: number): BsbVerse[] | undefined {
  const book = findBook(bookName);
  if (!book) return undefined;
  if (chapter < 1 || chapter > book.chapterVerses.length) return undefined;
  const bundled = bsbBookChapter(book.name, chapter);
  if (bundled && bundled.length > 0) return bundled;
  try {
    const verses = loadOfficialMap().get(book.name)?.get(chapter);
    return verses && verses.length > 0 ? verses : undefined;
  } catch {
    return undefined;
  }
}

export function officialBsbBookBySlug(slug: string): { name: string; slug: string; lastChapter: number } | undefined {
  const book = BOOKS.find((entry) => entry.name.toLowerCase().replace(/\s+/g, "-") === slug);
  if (!book) return undefined;
  return { name: book.name, slug, lastChapter: book.chapterVerses.length };
}

/** Used by tests to parse a fixture string without touching the full file. */
export function parseOfficialBsbFixture(text: string): ChapterMap {
  return parseOfficialBsb(text);
}
