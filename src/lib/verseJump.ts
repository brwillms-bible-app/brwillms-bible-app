/**
 * Fast verse / chapter jump (Barry, Dec 19, 2026): typed Bible references ("Jn 3:16", "Ps 23:1",
 * "1 Cor 13:4", "Gen 12", "john 3 16", "Song 2:1", "John 3:16-18") and the Book -> Chapter -> Verse
 * tap picker both resolve through this one module.
 *
 * Client-safe: verse COUNTS and names only, never Scripture text.
 */
import { BOOKS, findBook, type BookInfo } from "@/lib/bible/books";
import { OT_BOOKS } from "@/lib/otBooks";

export interface JumpBook {
  number: number;
  /** Name shown in the app ("Psalms", "Song of Solomon"). */
  name: string;
  /** Canonical name in bible/books.ts ("Psalm", "Song of Solomon"). */
  canonicalName: string;
  /** Switcher / hub slug ("psalms", "song-of-solomon"). */
  slug: string;
  /** /book/<slug> chapter reader opens for this book. */
  built: boolean;
  chapterVerses: number[];
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

/** All 66 books in print order. `built` lists the slugs whose /book/<slug> chapter reader opens. */
export function jumpBooks(built: readonly string[]): JumpBook[] {
  const open = new Set(built);
  return BOOKS.map((book) => {
    const ot = book.number <= OT_BOOKS.length ? OT_BOOKS[book.number - 1] : undefined;
    const slug = ot ? ot.slug : slugify(book.name);
    return {
      number: book.number,
      name: ot ? ot.name : book.name,
      canonicalName: book.name,
      slug,
      built: open.has(slug),
      chapterVerses: book.chapterVerses,
    };
  });
}

/** The slug the /read/<slug>/<chapter> plain reader uses (from the canonical book name). */
export function readSlugFor(book: Pick<JumpBook, "canonicalName">): string {
  return slugify(book.canonicalName);
}

/**
 * Where a jump lands: built books open /book/<slug>/<chapter>, every other book /read/<readSlug>/<chapter>
 * (Psalms is /read/psalm, Song of Solomon is /read/song-of-solomon). A verse adds the #vN anchor.
 */
export function jumpHref(book: JumpBook, chapter: number, verse?: number | null): string {
  const base = book.built ? `/book/${book.slug}/${chapter}` : `/read/${readSlugFor(book)}/${chapter}`;
  return typeof verse === "number" && verse >= 1 ? `${base}#v${verse}` : base;
}

export interface JumpTarget {
  book: JumpBook;
  chapter: number;
  verse?: number;
  endVerse?: number;
  endChapter?: number;
  /** "John 3:16", "John 3:16-18", "Genesis 12", "Jude 3". */
  label: string;
  href: string;
}

export type JumpParse =
  | { kind: "empty" }
  | { kind: "reference"; target: JumpTarget }
  | { kind: "book"; book: JumpBook }
  | { kind: "invalid"; book?: JumpBook; message: string }
  | { kind: "keyword"; query: string };

const EXTRA_ALIASES: Record<string, string[]> = {
  Psalm: ["psalm", "pss", "pslm"],
  "Song of Solomon": ["song of songs", "canticles", "cant", "songs"],
  Revelation: ["revelations", "apocalypse"],
  Philippians: ["philippians"],
  Philemon: ["philemon"],
};

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const extraLookup = new Map<string, string>();
for (const [name, list] of Object.entries(EXTRA_ALIASES)) for (const a of list) extraLookup.set(norm(a), name);

function lookupBook(name: string): BookInfo | undefined {
  const direct = findBook(name);
  if (direct) return direct;
  const extra = extraLookup.get(norm(name));
  return extra ? BOOKS.find((b) => b.name === extra) : undefined;
}

function displayName(book: BookInfo, books: readonly JumpBook[]): JumpBook {
  return books.find((b) => b.number === book.number)!;
}

function clean(input: string): string {
  return input
    .trim()
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u00a0]/g, " ")
    .replace(/\s+/g, " ");
}

/**
 * Parse what the reader typed.
 * - a reference with a chapter -> "reference"
 * - a book name alone -> "book" (the picker then shows its chapters)
 * - a reference that names a real book but a chapter/verse that does not exist -> "invalid"
 * - anything else -> "keyword"
 */
export function parseJump(input: string, books: readonly JumpBook[]): JumpParse {
  const raw = clean(input ?? "");
  if (!raw) return { kind: "empty" };
  if (raw.length > 80) return { kind: "keyword", query: raw.slice(0, 80) };

  const whole = lookupBook(raw.replace(/\.$/, ""));
  if (whole && !/\d\s*$/.test(raw.replace(/^(?:[1-3]|i{1,3})\s/i, ""))) {
    return { kind: "book", book: displayName(whole, books) };
  }
  // Roman-numeral prefixes on abbreviations: "I Cor 13:4", "II Tim 1:7", "III Jn 1".
  const roman = /^(III|II|I)\s+(?=\S)/i.exec(raw);
  const normalized = roman ? `${["i", "ii", "iii"].indexOf(roman[1]!.toLowerCase()) + 1} ${raw.slice(roman[0].length)}` : raw;
  return parseJumpBody(normalized, raw, books);
}

function parseJumpBody(raw: string, original: string, books: readonly JumpBook[]): JumpParse {
  const whole2 = lookupBook(raw.replace(/\.$/, ""));
  if (whole2 && raw !== original) return { kind: "book", book: displayName(whole2, books) };
  // "1", "2", "3" or "I" alone: not a book yet, offer numbered books as suggestions instead.
  if (/^(?:[1-3]|i{1,3}|ii|iii)$/i.test(raw)) return { kind: "keyword", query: raw };

  const m = /^(.+?)\.?\s*(\d+)(?:(?:\s*[:.,]\s*|\s+|\s*v(?:s|erse)?\.?\s*)(\d+))?(?:\s*-\s*(\d+)(?:\s*[:.]\s*(\d+))?)?\s*\.?$/i.exec(raw);
  if (!m) return { kind: "keyword", query: original };
  const [, namePart, aStr, vStr, cStr, dStr] = m;
  const info = lookupBook(namePart!.replace(/\.$/, ""));
  if (!info) return { kind: "keyword", query: original };
  const book = displayName(info, books);
  const chapters = book.chapterVerses.length;
  const single = chapters === 1;
  const a = Number(aStr);
  const v = vStr !== undefined ? Number(vStr) : undefined;
  const c = cStr !== undefined ? Number(cStr) : undefined;
  const d = dStr !== undefined ? Number(dStr) : undefined;

  let chapter: number;
  let verse: number | undefined;
  let endVerse: number | undefined;
  let endChapter: number | undefined;

  if (single && v === undefined) {
    // "Jude 3", "Jude 3-5": verses of the one chapter.
    chapter = 1;
    verse = a;
    if (d !== undefined) return { kind: "invalid", book, message: "That reference is not clear." };
    if (c !== undefined) endVerse = c;
  } else if (single && a !== 1) {
    return { kind: "invalid", book, message: `${book.name} has 1 chapter.` };
  } else {
    chapter = a;
    verse = v;
    if (c !== undefined && d !== undefined) {
      endChapter = c;
      endVerse = d;
    } else if (c !== undefined) {
      if (verse !== undefined) endVerse = c;
      else endChapter = c; // "Genesis 1-2": whole chapters, open the first.
    }
  }

  if (chapter < 1 || chapter > chapters) {
    return { kind: "invalid", book, message: `${book.name} has ${chapters} chapter${chapters === 1 ? "" : "s"}.` };
  }
  const inChapter = book.chapterVerses[chapter - 1]!;
  if (verse !== undefined && (verse < 1 || verse > inChapter)) {
    return {
      kind: "invalid",
      book,
      message: `${book.name} ${single ? "" : chapter}`.trim() + ` has ${inChapter} verses.`,
    };
  }
  if (endVerse !== undefined && endChapter === undefined && verse !== undefined && endVerse < verse) endVerse = undefined;
  if (endVerse !== undefined && endChapter === undefined && endVerse > inChapter) endVerse = inChapter;

  const unit = single ? book.name : `${book.name} ${chapter}`;
  let label = verse !== undefined ? (single ? `${book.name} ${verse}` : `${unit}:${verse}`) : unit;
  if (endChapter !== undefined && endChapter !== chapter && endChapter <= chapters) {
    label += endVerse !== undefined ? `-${endChapter}:${endVerse}` : `-${endChapter}`;
  } else if (endVerse !== undefined && verse !== undefined && endVerse > verse) {
    label += `-${endVerse}`;
  }
  return {
    kind: "reference",
    target: { book, chapter, verse, endVerse, endChapter, label, href: jumpHref(book, chapter, verse) },
  };
}

/** Books whose name or abbreviation starts with what was typed ("jo" -> Job, Joel, Jonah, Joshua, John ...). */
export function suggestBooks(input: string, books: readonly JumpBook[], limit = 8): JumpBook[] {
  const raw = clean(input ?? "");
  if (!raw || /\d+\s*[:.]/.test(raw)) return [];
  // Drop a trailing chapter/verse part so "joh 3" still suggests John.
  const namePart = raw.replace(/\s*\d+(?:\s*[:.]?\s*\d+)?(?:\s*-\s*\d+(?:\s*[:.]\s*\d+)?)?\s*$/, "").trim() || raw;
  const q = norm(namePart);
  if (!q) return [];
  const prefixDigit = /^([1-3])/.exec(q)?.[1];
  const out: JumpBook[] = [];
  for (const b of books) {
    const info = BOOKS[b.number - 1]!;
    const names = [b.name, b.canonicalName, ...info.aliases, ...(EXTRA_ALIASES[b.canonicalName] ?? [])].map(norm);
    const numbered = /^([1-3]) (.+)$/.exec(b.canonicalName);
    if (numbered) {
      const roman = ["i", "ii", "iii"][Number(numbered[1]) - 1]!;
      names.push(norm(roman + numbered[2]));
    }
    const hit = names.some((n) => n.startsWith(q)) || (prefixDigit !== undefined && q === prefixDigit && numbered?.[1] === prefixDigit);
    if (hit) out.push(b);
    if (out.length >= limit) break;
  }
  return out;
}
