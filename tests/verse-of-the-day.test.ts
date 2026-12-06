import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PD_TRANSLATION_IDS, versesForTranslation } from "@/lib/scripture/pdGenesis";
import { bsbBookRange } from "@/lib/scripture/bsbGenesis";
import {
  bibleHubBsbHref,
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

  it("links Genesis and John in-app and other books to the BibleHub BSB chapter used by the reading plan", () => {
    expect(inAppChapterPath("Genesis", 1, 1)).toBe("/book/genesis/1#v1");
    expect(inAppChapterPath("John", 3, 16)).toBe("/book/john/3#v16");
    expect(inAppChapterPath("Romans", 8, 28)).toBeNull();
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
    expect(bibleHubBsbHref("Romans", 8)).toBe("https://biblehub.com/bsb/romans/8.htm");
    expect(bibleHubBsbHref("Psalm", 23)).toBe("https://biblehub.com/bsb/psalms/23.htm");
    expect(bibleHubBsbHref("Song of Solomon", 8)).toBe("https://biblehub.com/bsb/songs/8.htm");
    expect(bibleHubBsbHref("1 Samuel", 16)).toBe("https://biblehub.com/bsb/1_samuel/16.htm");
    expect(votdContextLink("Romans 8:28")?.href).toBe("https://biblehub.com/bsb/romans/8.htm");
    expect(votdContextLink("Psalm 23:1")?.inApp).toBe(false);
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
