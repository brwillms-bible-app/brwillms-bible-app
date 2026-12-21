import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PD_TRANSLATION_IDS, versesForTranslation } from "@/lib/scripture/pdGenesis";
import { bsbBookRange, bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { BOOKS } from "@/lib/bible/books";
import {
  bundledVerseText,
  chicagoDateString,
  dayNumberFromStamp,
  gcd,
  inAppChapterPath,
  localDateString,
  parseVotd,
  parseVotdRef,
  shouldShowVotd,
  verseForDate,
  verseFromPool,
  verseRefForDate,
  votdContextLink,
  votdIndexForDate,
  votdSharePayload,
  votdShareText,
  VOTD_CYCLE_MULTIPLIER,
  VOTD_EPOCH,
  VOTD_POOL,
  VOTD_REFS,
  VOTD_SOURCE_URL,
  VOTD_STORAGE_KEY,
  VOTD_TIME_ZONE,
} from "@/lib/verseOfTheDay";

const root = path.resolve(__dirname, "..");

function parseBsbTxt(file: string): Map<string, string> {
  const table = new Map<string, string>();
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!raw.includes("\t")) continue;
    const tab = raw.indexOf("\t");
    const ref = raw.slice(0, tab).trim();
    const text = raw.slice(tab + 1);
    if (/^(?:[1-3] )?[A-Za-z]/.test(ref) && ref.includes(":")) table.set(ref, text);
  }
  return table;
}

function sourceTextForRef(ref: string, table: Map<string, string>): string {
  const parsed = parseVotdRef(ref);
  if (!parsed) throw new Error(`Bad ref ${ref}`);
  const parts: string[] = [];
  for (let verse = parsed.startVerse; verse <= parsed.endVerse; verse += 1) {
    const key = `${parsed.book} ${parsed.chapter}:${verse}`;
    const text = table.get(key);
    if (text == null) throw new Error(`Missing source ${key}`);
    parts.push(text);
  }
  return parts.join(" ");
}

describe("verse of the day", () => {
  it("stores only the last Chicago date in pba.votd.v1 and shows once per day", () => {
    expect(VOTD_STORAGE_KEY).toBe("pba.votd.v1");
    expect(VOTD_TIME_ZONE).toBe("America/Chicago");
    expect(parseVotd({ lastShown: "2026-11-21" })).toEqual({ lastShown: "2026-11-21" });
    expect(parseVotd({ lastShown: "junk" })).toEqual({ lastShown: null });
    const today = "2026-11-22";
    expect(shouldShowVotd({ enabled: true, lastShown: null, today })).toBe(true);
    expect(shouldShowVotd({ enabled: true, lastShown: today, today })).toBe(false);
    expect(shouldShowVotd({ enabled: true, lastShown: "2026-11-21", today })).toBe(true);
    expect(shouldShowVotd({ enabled: false, lastShown: null, today })).toBe(false);
    expect(shouldShowVotd({ enabled: true, lastShown: null, today, pathname: "/support" })).toBe(false);
    expect(shouldShowVotd({ enabled: true, lastShown: null, today, hardResetOpen: true })).toBe(false);
    expect(localDateString(new Date(2026, 10, 21, 23, 30))).toBe("2026-11-21");
  });

  it("picks the date in America/Chicago so everyone sees the same verse that day", () => {
    // 2026-11-22 00:30 CST = 2026-11-22 06:30 UTC
    expect(chicagoDateString(new Date("2026-11-22T06:30:00Z"))).toBe("2026-11-22");
    // Still Nov 21 in Chicago just before midnight CST
    expect(chicagoDateString(new Date("2026-11-22T05:45:00Z"))).toBe("2026-11-21");
    // Same instant, same stamp, regardless of the machine timezone
    const stamp = chicagoDateString(new Date("2026-11-22T18:00:00Z"));
    expect(stamp).toBe("2026-11-22");
    expect(verseRefForDate(stamp)).toBe(verseForDate(stamp).ref);
  });

  it("uses a curated whole-Bible BSB pool of at least 365 standalone verses", () => {
    expect(VOTD_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
    expect(VOTD_POOL.length).toBeGreaterThanOrEqual(365);
    expect(VOTD_REFS).toHaveLength(VOTD_POOL.length);
    expect(new Set(VOTD_REFS).size).toBe(VOTD_POOL.length);
    const books = new Set(VOTD_REFS.map((ref) => parseVotdRef(ref)?.book));
    expect(books.size).toBe(66);
    expect(VOTD_REFS).toEqual(expect.arrayContaining(["Genesis 1:1", "John 3:16", "Psalm 23:1", "Romans 8:28"]));
    for (const verse of VOTD_POOL) {
      expect(verse.text.length, verse.ref).toBeGreaterThan(10);
      expect(verseFromPool(verse.ref)?.text).toBe(verse.text);
      expect(bundledVerseText(verse.ref, "bsb")?.text).toBe(verse.text);
    }
  });

  it("picks a verse deterministically by date and does not repeat within a cycle", () => {
    expect(gcd(VOTD_CYCLE_MULTIPLIER, VOTD_POOL.length)).toBe(1);
    expect(dayNumberFromStamp(VOTD_EPOCH)).toBe(0);
    expect(verseRefForDate("2026-01-01")).toBe(VOTD_REFS[votdIndexForDate("2026-01-01")]);
    expect(verseRefForDate("2026-11-22")).toBe(verseRefForDate("2026-11-22"));
    expect(verseRefForDate("2026-01-02")).not.toBe(verseRefForDate("2026-01-01"));
    const seen = new Set<string>();
    const start = Date.UTC(2026, 0, 1);
    for (let i = 0; i < VOTD_POOL.length; i += 1) {
      const date = new Date(start + i * 86400000);
      const stamp = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
      const ref = verseRefForDate(stamp);
      expect(seen.has(ref), `repeat of ${ref} on ${stamp}`).toBe(false);
      seen.add(ref);
    }
    expect(seen.size).toBe(VOTD_POOL.length);
    // The next day after a full cycle may repeat, but only after every verse has appeared.
    const after = new Date(start + VOTD_POOL.length * 86400000);
    const afterStamp = `${after.getUTCFullYear()}-${String(after.getUTCMonth() + 1).padStart(2, "0")}-${String(after.getUTCDate()).padStart(2, "0")}`;
    expect(verseRefForDate(afterStamp)).toBe(verseRefForDate("2026-01-01"));
  });

  it("keeps official BSB wording verbatim against the source and bundled Genesis and John", () => {
    for (const verse of VOTD_POOL) {
      const parsed = parseVotdRef(verse.ref);
      expect(parsed, verse.ref).toBeTruthy();
      if (!parsed) continue;
      if (parsed.book !== "Genesis" && parsed.book !== "John") continue;
      const official = bsbBookRange(parsed.book, parsed.chapter, parsed.startVerse, parsed.endVerse);
      expect(official?.length, verse.ref).toBe(parsed.endVerse - parsed.startVerse + 1);
      expect(official!.map((item) => item.text).join(" ")).toBe(verse.text);
    }

    const vendor = path.join(root, "scripts/vendor/bsb.txt");
    if (!fs.existsSync(vendor)) {
      expect(VOTD_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
      return;
    }
    const table = parseBsbTxt(vendor);
    for (const verse of VOTD_POOL) {
      expect(sourceTextForRef(verse.ref, table), verse.ref).toBe(verse.text);
    }
  });

  it("links every Verse of the Day entry in-app, for all 66 books, with no outside Bible website", () => {
    expect(inAppChapterPath("Genesis", 1, 1)).toBe("/book/genesis/1#v1");
    expect(inAppChapterPath("John", 3, 16)).toBe("/book/john/3#v16");
    expect(inAppChapterPath("Romans", 8, 28)).toBe("/book/romans/8#v28");
    expect(inAppChapterPath("Psalm", 121, 7)).toBe("/book/psalms/121#v7");
    expect(inAppChapterPath("Psalms", 23, 1)).toBe("/book/psalms/23#v1");
    expect(votdContextLink("Genesis 1:1")).toEqual({
      href: "/book/genesis/1#v1",
      inApp: true,
      book: "Genesis",
      chapter: 1,
      startVerse: 1,
    });
    expect(votdContextLink("John 3:16", "https://example.com")).toEqual({
      href: "https://example.com/book/john/3#v16",
      inApp: true,
      book: "John",
      chapter: 3,
      startVerse: 16,
    });
    expect(votdContextLink("Romans 8:28")?.href).toBe("/book/romans/8#v28");
    expect(votdContextLink("Psalm 121:7")).toEqual({
      href: "/book/psalms/121#v7",
      inApp: true,
      book: "Psalm",
      chapter: 121,
      startVerse: 7,
    });

    // Every pooled verse: internal route, valid slug, chapter and verse inside the book's range.
    const slugs = new Set<string>();
    for (const verse of VOTD_POOL) {
      const link = votdContextLink(verse.ref);
      expect(link, verse.ref).toBeTruthy();
      if (!link) continue;
      expect(link.inApp, verse.ref).toBe(true);
      expect(link.href, verse.ref).not.toMatch(/^https?:/i);
      const m = /^\/book\/([a-z0-9-]+)\/(\d+)#v(\d+)$/.exec(link.href);
      expect(m, verse.ref + " -> " + link.href).toBeTruthy();
      if (!m) continue;
      const book = bundledBookBySlug(m[1]);
      expect(book, verse.ref + " slug " + m[1]).toBeTruthy();
      if (!book) continue;
      const chapter = Number(m[2]);
      const v = Number(m[3]);
      expect(chapter, verse.ref).toBe(link.chapter);
      expect(chapter, verse.ref).toBeGreaterThanOrEqual(1);
      expect(chapter, verse.ref).toBeLessThanOrEqual(book.lastChapter);
      expect(v, verse.ref).toBe(link.startVerse);
      expect(v, verse.ref).toBeLessThanOrEqual(book.counts[chapter]);
      slugs.add(m[1]);
    }
    expect(slugs.has("psalms")).toBe(true);
  });

  it("resolves a first chapter and verse of every one of the 66 books to its internal chapter page", () => {
    expect(BOOKS).toHaveLength(66);
    for (const info of BOOKS) {
      const path = inAppChapterPath(info.name, 1, 1);
      expect(path, info.name).toBeTruthy();
      const m = /^\/book\/([a-z0-9-]+)\/1#v1$/.exec(path ?? "");
      expect(m, info.name + " -> " + path).toBeTruthy();
      expect(bundledBookBySlug(m![1]), info.name).toBeTruthy();
      // Last chapter of each book resolves too; one past the end does not.
      const last = info.chapterVerses.length;
      expect(inAppChapterPath(info.name, last, 1), info.name).toBe("/book/" + m![1] + "/" + last + "#v1");
      expect(inAppChapterPath(info.name, last + 1, 1), info.name).toBeNull();
    }
    expect(inAppChapterPath("Psalm", 151, 1)).toBeNull();
    expect(inAppChapterPath("Psalm", 117, 3)).toBeNull();
    expect(votdContextLink("Not A Book 1:1")).toBeNull();
  });

  it("shares an internal Emmaus link, never an outside Bible website", () => {
    const psalm = verseFromPool("Psalm 121:7") ?? VOTD_POOL.find((v) => v.ref.startsWith("Psalm "))!;
    const payload = votdSharePayload(psalm, "https://example.com/");
    expect(payload.url).toMatch(/^https:\/\/example\.com\/book\/psalms\/\d+#v\d+$/);
    for (const verse of VOTD_POOL) {
      expect(votdSharePayload(verse, "https://example.com").url, verse.ref).not.toMatch(/biblehub|biblegateway|bible\.com/i);
    }
  });

  it("renders Read in context as an internal Next link only (no target=_blank fallback)", () => {
    const src = fs.readFileSync(path.join(root, "src/components/HomeVerseCard.tsx"), "utf8");
    expect(src).not.toContain("_blank");
    expect(src).not.toContain("biblehub");
    const core = fs.readFileSync(path.join(root, "src/lib/votdCore.ts"), "utf8");
    expect(core).not.toContain("biblehub.com");
  });

  it("builds a share payload from the official text and does not change the wording", () => {
    const john = verseFromPool("John 3:16")!;
    const body = votdShareText(john);
    expect(body.startsWith(john.text)).toBe(true);
    expect(body).toContain("John 3:16");
    expect(body).toContain("(BSB)");
    expect(body.includes(john.text)).toBe(true);
  });

  it("is a small card in the Home page, never a pop-up, with save, share and read-in-context", () => {
    const src = fs.readFileSync(path.join(root, "src/components/HomeVerseCard.tsx"), "utf8");
    // Not a dialog: nothing opens over the page or traps focus.
    for (const modal of ['role="dialog"', "aria-modal", "votd-backdrop", "Escape", "markVotdShown", "Amen", "focus()"]) {
      expect(src, modal).not.toContain(modal);
    }
    expect(src).toContain("aria-labelledby");
    expect(src).toContain("chicagoDateString");
    expect(src).toContain("verseForDate");
    expect(src).toContain('data-testid="votd-share"');
    expect(src).toContain("navigator.share");
    expect(src).toContain("copyTextToClipboard");
    expect(src).toContain("Read in context");
    expect(src).toContain('data-testid="votd-context"');
    expect(src).toContain("settings.showVerseOfTheDay");
    expect(src).not.toContain("translation=esv");
    expect(src).not.toContain("/api/passage");
    expect(src).not.toMatch(/localStorage\.setItem\([^)]*text/);
    const settings = fs.readFileSync(path.join(root, "src/components/SettingsMenu.tsx"), "utf8");
    expect(settings).toContain('label="Show verse of the day"');
  });

  it("still resolves bundled public-domain Genesis text for older favorites", () => {
    expect(versesForTranslation(PD_TRANSLATION_IDS[0], "Genesis 1:1")?.length).toBeGreaterThan(0);
  });
});
