import "server-only";
import fs from "node:fs";
import path from "node:path";
import { findBook } from "@/lib/bible/books";
import { builtBookSlugs } from "@/lib/bookSwitcher";
import { getBookIndex } from "@/lib/books";
import { jumpBooks, jumpHref, type JumpBook } from "@/lib/verseJump";
import { parseReference } from "@/lib/bible/reference";
import { maps, routes } from "@/lib/content";
import { hasLandingPage } from "@/lib/bookLanding";
import { profileHref } from "@/lib/personHrefs";
import { CURATED_PASSAGES } from "@/lib/curatedPassages";
import { isCrisisQuery, searchTopics } from "@/lib/topics/naves";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";

import type { KeywordResults, MapHit, PassageHit, PersonHit, SceneHit, TopicHit, VerseHit } from "@/lib/verseJumpTypes";
export type { KeywordResults, MapHit, PassageHit, PersonHit, SceneHit, TopicHit, VerseHit };

interface VerseRow {
  book: JumpBook;
  chapter: number;
  verse: number;
  text: string;
  lower: string;
}

let verseCache: VerseRow[] | null = null;
let sceneCache: SceneHit[] | null = null;
let personCache: PersonRow[] | null = null;
let mapCache: MapRow[] | null = null;
let passageCache: PassageRow[] | null = null;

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


/** Every query word starts a word in the text ("pil" matches "Pontius Pilate"; "ate" does not). */
function wordsMatch(hay: string, words: readonly string[]): boolean {
  const hayWords = hay.split(" ").filter(Boolean);
  return words.every((w) => hayWords.some((h) => h.startsWith(w)));
}

function normText(s: string): string {
  return tokens(s).join(" ");
}

interface PersonRow extends PersonHit {
  slug: string;
  nameNorm: string;
}

function loadPeople(): PersonRow[] {
  if (personCache) return personCache;
  const out: PersonRow[] = [];
  for (const book of books().filter((b) => b.built)) {
    const index = getBookIndex(book.slug);
    if (!index) continue;
    for (const person of index.cast) {
      // The shared narrator card is a guide, not a person in the story to look up by name.
      if (person.id === "narrator") continue;
      const nameNorm = normText(person.name);
      out.push({
        id: person.id,
        slug: book.slug,
        name: person.name,
        book: book.name,
        role: person.role ?? "",
        href: profileHref(book.slug, person.id),
        nameNorm,
      });
    }
  }
  personCache = out;
  return out;
}

function searchPeople(words: string[], phrase: string, limit = 8): PersonHit[] {
  return loadPeople()
    .map((p) => {
      if (!wordsMatch(p.nameNorm, words)) return null;
      const score = p.nameNorm === phrase ? 0 : p.nameNorm.startsWith(phrase) ? 1 : 2;
      return { p, score };
    })
    .filter((x): x is { p: PersonRow; score: number } => x !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ p }) => ({ id: p.slug + "/" + p.id, name: p.name, book: p.book, role: p.role, href: p.href }));
}

interface MapRow {
  id: string;
  title: string;
  book: string;
  detail: string;
  href: string;
  /** Normalized text matched against the query (a map title, or a place name). */
  matchNorm: string;
  isPlace: boolean;
}

/** Where a book's maps live: the landing page's Maps group, or the hub map section on older hubs. */
function bookMapHref(slug: string): string {
  return hasLandingPage(slug) ? "/book/" + slug + "#maps" : "/book/" + slug + "#hub-map";
}

function loadMaps(): MapRow[] {
  if (mapCache) return mapCache;
  const out: MapRow[] = [];
  for (const book of books().filter((b) => b.built)) {
    const index = getBookIndex(book.slug);
    if (!index) continue;
    const mediaMaps = (index.media ?? []).filter((m) => m.kind === "map" && m.mapId);
    const ids = new Set<string>([
      ...(index.overviewMapIds ?? []),
      ...(index.mapId ? [index.mapId] : []),
      ...mediaMaps.map((m) => m.mapId!),
    ]);
    const routeIds = new Set<string>(index.overviewRouteIds ?? []);
    for (const m of mediaMaps) for (const r of m.routeIds ?? []) routeIds.add(r);
    const mediaTitle = new Map(mediaMaps.map((m) => [m.mapId!, m.title]));
    const href = bookMapHref(book.slug);
    const places: string[] = [];
    const seenPlace = new Set<string>();
    const addPlace = (name: string) => {
      const norm = normText(name);
      if (!norm || seenPlace.has(norm)) return;
      seenPlace.add(norm);
      places.push(name);
    };
    let mapCount = 0;
    let firstMapId: string | undefined;
    for (const id of ids) {
      const map = maps[id];
      if (!map) continue;
      mapCount++;
      firstMapId ??= id;
      const title = mediaTitle.get(id) ?? map.title;
      for (const place of map.places ?? []) addPlace(place.name);
      out.push({
        id: book.slug + "/" + id,
        title,
        book: book.name,
        detail: book.name + " map",
        // Open that one map in its popup on the Maps page, not the book's whole maps list.
        href: "/maps?map=" + encodeURIComponent(book.slug + "/" + id),
        matchNorm: normText(title),
        isPlace: false,
      });
    }
    for (const r of routeIds) {
      for (const stop of routes[r]?.stops ?? []) addPlace(stop.name);
    }
    // Places: one hit per book, so "Jericho" lists each book's map once rather than every close-up.
    if (mapCount > 0) {
      for (const name of places) {
        const norm = normText(name);
        out.push({
          id: book.slug + "/place/" + norm.replace(/ /g, "-"),
          title: name,
          book: book.name,
          detail: "On the " + book.name + " map",
          // Open the book main map in its popup on the Maps page rather than a list of maps.
          href: firstMapId ? "/maps?map=" + encodeURIComponent(book.slug + "/" + firstMapId) : href,
          matchNorm: norm,
          isPlace: true,
        });
      }
    }
  }
  mapCache = out;
  return out;
}

/** "map" / "maps" (or "bible maps", "show maps") asks for the Maps group: one map row per open book. */
function isMapsQuery(words: string[]): boolean {
  const filler = new Set(["bible", "the", "show", "see", "view", "open", "all", "find"]);
  const core = words.filter((w) => !filler.has(w));
  return core.length === 1 && (core[0] === "map" || core[0] === "maps");
}

function allBookMaps(): MapHit[] {
  const out: MapHit[] = [];
  const seen = new Set<string>();
  for (const m of loadMaps()) {
    if (m.isPlace || seen.has(m.book)) continue;
    seen.add(m.book);
    out.push({ id: m.id, title: m.title, book: m.book, detail: m.detail, href: "/maps" });
  }
  return out;
}

function searchMaps(words: string[], phrase: string, limit = 5): MapHit[] {
  if (isMapsQuery(words)) return allBookMaps();
  const hits = loadMaps()
    .map((m) => {
      if (!wordsMatch(m.matchNorm, words)) return null;
      const exact = m.matchNorm === phrase;
      const starts = m.matchNorm.startsWith(phrase);
      const score = (m.isPlace ? 0 : 0) + (exact ? 0 : starts ? 1 : m.isPlace ? 3 : 2);
      return { m, score };
    })
    .filter((x): x is { m: MapRow; score: number } => x !== null)
    .sort((a, b) => a.score - b.score);
  // One row per book: the best-matching map title or place on that book's maps.
  const seen = new Set<string>();
  const out: MapHit[] = [];
  for (const { m } of hits) {
    if (seen.has(m.book)) continue;
    seen.add(m.book);
    out.push({ id: m.id, title: m.title, book: m.book, detail: m.detail, href: m.href });
    if (out.length >= limit) break;
  }
  return out;
}

interface PassageRow extends PassageHit {
  hay: string[];
  titleNorm: string;
}

function loadPassages(): PassageRow[] {
  if (passageCache) return passageCache;
  const bySlug = new Map(books().map((b) => [b.slug, b]));
  const sceneIds = new Set(loadScenes().map((sc) => sc.id));
  passageCache = CURATED_PASSAGES.flatMap((c) => {
    const book = bySlug.get(c.book);
    if (!book) return [];
    const sceneOk = Boolean(c.sceneId && book.built && sceneIds.has(c.sceneId));
    return [
      {
        id: c.id,
        title: c.title,
        reference: c.reference,
        href: jumpHref(book, c.chapter, c.verse),
        ...(sceneOk ? { sceneHref: "/scene/" + c.sceneId } : {}),
        hay: [normText(c.title), normText(c.reference), ...c.keywords.map(normText)],
        titleNorm: normText(c.title),
      },
    ];
  });
  return passageCache;
}

function searchPassages(words: string[], phrase: string, limit = 6): PassageHit[] {
  return loadPassages()
    .map((p) => {
      if (!p.hay.some((h) => wordsMatch(h, words))) return null;
      const score = p.hay.includes(phrase) ? 0 : p.titleNorm.startsWith(phrase) ? 1 : 2;
      return { p, score };
    })
    .filter((x): x is { p: PassageRow; score: number } => x !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ p }) => ({
      id: p.id,
      title: p.title,
      reference: p.reference,
      href: p.href,
      ...(p.sceneHref ? { sceneHref: p.sceneHref } : {}),
    }));
}

export function keywordSearch(query: string, limit = 12): KeywordResults {
  const q = query.trim().slice(0, 80);
  const words = tokens(q);
  if (words.length === 0 || q.length < 2) return { query: q, scenes: [], people: [], maps: [], passages: [], topics: [], verses: [], verseTotal: 0 };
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
  const crisis = isCrisisQuery(q);
  const crisisData = crisis ? buildFeelingFinderData() : null;
  return {
    query: q,
    ...(crisisData
      ? { crisis: true, crisisPassages: crisisData.crisisPassages, ...(crisisData.crisisBridge ? { crisisBridge: crisisData.crisisBridge } : {}) }
      : {}),
    scenes,
    people: searchPeople(words, phrase),
    maps: searchMaps(words, phrase),
    passages: searchPassages(words, phrase),
    topics: searchTopics(q, 5).map((t) => ({
      slug: t.slug,
      title: t.title,
      refCount: t.refCount,
      openBookRefCount: t.openBookRefCount,
      href: t.href,
    })),
    verses,
    verseTotal: matches.length,
  };
}
