import "server-only";
import fs from "node:fs";
import path from "node:path";
import { findBook } from "@/lib/bible/books";
import { builtBookSlugs } from "@/lib/bookSwitcher";
import { getBookIndex } from "@/lib/books";
import { jumpBooks, jumpHref, type JumpBook } from "@/lib/verseJump";
import { parseReference } from "@/lib/bible/reference";

import type { KeywordResults, SceneHit, VerseHit } from "@/lib/verseJumpTypes";
export type { KeywordResults, SceneHit, VerseHit };

interface VerseRow {
  book: JumpBook;
  chapter: number;
  verse: number;
  text: string;
  lower: string;
}

let verseCache: VerseRow[] | null = null;
let sceneCache: SceneHit[] | null = null;

function books(): JumpBook[] {
  return jumpBooks(builtBookSlugs());
}

function loadVerses(): VerseRow[] {
  if (verseCache) return verseCache;
  const list = books();
  const byCanonical = new Map(list.map((b) => [b.canonicalName, b]));
  const rows: VerseRow[] = [];
  const text = fs.readFileSync(path.join(process.cwd(), "data/bsb-official.txt"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const m = /^(.+?)\s+(\d+):(\d+)$/.exec(line.slice(0, tab).trim());
    if (!m) continue;
    const info = findBook(m[1]!);
    const book = info ? byCanonical.get(info.name) : undefined;
    if (!book) continue;
    const verseText = line.slice(tab + 1).replace(/\t/g, " ").trimEnd();
    rows.push({ book, chapter: Number(m[2]), verse: Number(m[3]), text: verseText, lower: verseText.toLowerCase() });
  }
  verseCache = rows;
  return rows;
}

function sceneChapterHref(book: JumpBook, reference: string): string {
  const parsed = parseReference(reference.replace(/[\u2013\u2014]/g, "-"));
  if (parsed.ok) return jumpHref(book, parsed.passage.startChapter, parsed.passage.startVerse);
  return jumpHref(book, 1);
}

function loadScenes(): SceneHit[] {
  if (sceneCache) return sceneCache;
  const out: SceneHit[] = [];
  for (const book of books().filter((b) => b.built)) {
    const index = getBookIndex(book.slug);
    if (!index) continue;
    for (const scene of index.scenes) {
      const ref = (scene as { reference?: string }).reference ?? "";
      out.push({
        id: scene.id,
        title: scene.title,
        book: book.name,
        reference: ref,
        // Land in the chapter reader at the scene's first verse, so audio and reading stay in the Word.
        href: sceneChapterHref(book, ref),
      });
    }
  }
  sceneCache = out;
  return out;
}

function tokens(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[\u201c\u201d\u2018\u2019"']/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
}

export function keywordSearch(query: string, limit = 12): KeywordResults {
  const q = query.trim().slice(0, 80);
  const words = tokens(q);
  if (words.length === 0 || q.length < 2) return { query: q, scenes: [], verses: [], verseTotal: 0 };
  const phrase = words.join(" ");

  const scenes = loadScenes()
    .map((s) => {
      const title = s.title.toLowerCase();
      const hay = `${title} ${s.reference.toLowerCase()} ${s.book.toLowerCase()}`;
      if (!words.every((w) => hay.includes(w))) return null;
      const score = title.includes(phrase) ? 0 : title.startsWith(words[0]!) ? 1 : 2;
      return { s, score };
    })
    .filter((x): x is { s: SceneHit; score: number } => x !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, 6)
    .map((x) => x.s);

  const matches: { row: VerseRow; score: number }[] = [];
  for (const row of loadVerses()) {
    if (!words.every((w) => row.lower.includes(w))) continue;
    const score = row.lower.includes(phrase) ? 0 : 1;
    matches.push({ row, score });
  }
  matches.sort((a, b) => a.score - b.score);
  const verses = matches.slice(0, limit).map(({ row }) => ({
    label: row.book.chapterVerses.length === 1 ? `${row.book.name} ${row.verse}` : `${row.book.name} ${row.chapter}:${row.verse}`,
    text: row.text,
    href: jumpHref(row.book, row.chapter, row.verse),
  }));
  return { query: q, scenes, verses, verseTotal: matches.length };
}
