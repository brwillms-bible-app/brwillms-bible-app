import "server-only";
import fs from "node:fs";
import path from "node:path";
import { findBook } from "@/lib/bible/books";
import { bsbBookChapter } from "@/lib/scripture/bsbGenesis";

export interface ChapterContextVerse {
  verse: number;
  text: string;
}

export interface ChapterContextData {
  bookSlug: string;
  bookName: string;
  chapter: number;
  verses: ChapterContextVerse[];
}

let bsbOfficialCache: Map<string, ChapterContextVerse[]> | null = null;

function loadOfficialBsbFallback(): Map<string, ChapterContextVerse[]> {
  if (bsbOfficialCache) return bsbOfficialCache;
  const map = new Map<string, ChapterContextVerse[]>();
  try {
    const filePath = path.join(process.cwd(), "data/bsb-official.txt");
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const tab = line.indexOf("\t");
      if (tab < 0) continue;
      const ref = line.slice(0, tab).trim();
      const text = line.slice(tab + 1).trim();
      const colon = ref.lastIndexOf(":");
      const space = ref.lastIndexOf(" ", colon);
      if (colon < 0 || space < 0) continue;
      const book = ref.slice(0, space).trim();
      const ch = Number(ref.slice(space + 1, colon));
      const v = Number(ref.slice(colon + 1));
      if (!Number.isFinite(ch) || !Number.isFinite(v)) continue;
      const key = book.toLowerCase() + "|" + ch;
      let arr = map.get(key);
      if (!arr) {
        arr = [];
        map.set(key, arr);
      }
      arr.push({ verse: v, text });
    }
  } catch {
    // Fallback file absent; bundled packs still cover all books.
  }
  bsbOfficialCache = map;
  return map;
}

/** Return official BSB verses for any book slug/name and chapter number. */
export function getChapterContext(bookSlugOrName: string, chapter: number): ChapterContextData | null {
  if (!bookSlugOrName || !Number.isFinite(chapter) || chapter < 1) return null;
  const info = findBook(bookSlugOrName);
  const bookName = info?.name ?? bookSlugOrName;
  const bookSlug = bookName.toLowerCase().replace(/\s+/g, "-");

  const bundled = bsbBookChapter(bookName, chapter);
  if (bundled && bundled.length > 0) {
    return {
      bookSlug,
      bookName,
      chapter,
      verses: bundled.map((v) => ({ verse: v.verse, text: v.text })),
    };
  }

  const fallback = loadOfficialBsbFallback();
  const candidates = [bookName.toLowerCase()];
  if (bookName === "Psalms") candidates.push("psalm");
  if (bookName === "Song of Solomon") candidates.push("song of songs");
  for (const key of candidates) {
    const found = fallback.get(key + "|" + chapter);
    if (found && found.length > 0) {
      return { bookSlug, bookName, chapter, verses: found };
    }
  }

  return null;
}
