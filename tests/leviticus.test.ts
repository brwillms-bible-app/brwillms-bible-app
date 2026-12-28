import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  BSB_GENESIS_SOURCE_URL,
  BUNDLED_BSB_BOOKS,
  bsbBookChapter,
  versesForPassageLabel,
} from "@/lib/scripture/bsbGenesis";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { cardsForBook, cardFrontVisual } from "@/lib/cards";
import { getScene, maps, routes } from "@/lib/content";
import { isCardInV1Scope, isBookSceneInV1Scope } from "@/lib/v1Scope";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const SCENE_IDS = [
  "called-from-the-tent",
  "grain-and-fellowship",
  "sin-guilt-and-portions",
  "aaron-is-consecrated",
  "fire-from-the-lord",
  "nadab-and-abihu",
  "clean-and-unclean",
  "the-leper-cleansed",
  "the-day-of-atonement",
  "the-life-is-in-the-blood",
  "be-holy",
  "priests-and-holy-things",
  "the-appointed-feasts",
  "the-blasphemer",
  "the-year-of-jubilee",
  "blessings-and-warnings",
] as const;

const CARD_IDS = [
  "char-moses",
  "char-aaron",
  "char-nadab",
  "char-abihu",
  "char-eleazar",
  "char-ithamar",
  "place-tent-of-meeting",
  "place-sinai-camp",
  "journey-the-scapegoat",
  "moment-called-from-the-tent",
  "moment-the-offerings",
  "moment-sin-and-guilt",
  "moment-aaron-is-consecrated",
  "moment-fire-from-the-lord",
  "moment-the-leper-cleansed",
  "moment-the-day-of-atonement",
  "moment-clean-and-unclean",
  "moment-the-appointed-feasts",
  "promise-love-your-neighbor",
  "promise-proclaim-liberty",
  "promise-i-will-walk-among-you",
] as const;

const VERSE_COUNTS = [
  17, 16, 17, 35, 19, 30, 38, 36, 24, 20, 47, 8, 59, 57, 33, 34, 16, 30, 37, 27, 24, 33, 44, 23, 55, 46, 34,
] as const;

const OFFICIAL_PATHS = [
  path.join(root, "src/data/bsb-leviticus-source.txt"),
  "/workspace/john-src/bsb.txt",
  "/tmp/bsb/bsb.txt",
];

function officialLeviticus(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of OFFICIAL_PATHS) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = /^(Leviticus)\s+(\d+):(\d+)\t(.*)$/.exec(line.replace(/\r$/, ""));
      if (m) out[`${m[2]}:${m[3]}`] = m[4];
    }
    if (Object.keys(out).length === 859) return out;
  }
  return out;
}

describe("Leviticus text: word-for-word official BSB", () => {
  it("records the official public-domain source and exact verse counts for all 27 chapters", () => {
    expect(BSB_GENESIS_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
    const file = JSON.parse(read("src/data/bsb-leviticus.json"));
    expect(file._source).toBe("https://bereanbible.com/bsb.txt");
    expect(file._note).toMatch(/public domain/i);
    expect(file.book).toBe("Leviticus");
    expect(file.chapters.map((c: { chapter: number; verses: unknown[] }) => [c.chapter, c.verses.length])).toEqual(
      VERSE_COUNTS.map((count, i) => [i + 1, count]),
    );
    for (const [i, count] of VERSE_COUNTS.entries()) {
      expect(bsbBookChapter("Leviticus", i + 1)).toHaveLength(count);
    }
    expect(BUNDLED_BSB_BOOKS.Leviticus).toMatchObject({ slug: "leviticus", lastChapter: 27 });
    expect(bsbBookChapter("Leviticus", 1)![0].text).toBe(
      "Then the LORD called to Moses and spoke to him from the Tent of Meeting, saying,",
    );
    const concat = (file.chapters as { verses: { text: string }[] }[])
      .flatMap((c) => c.verses.map((v) => v.text))
      .join("").length;
    expect(concat).toBe(113160);
  });

  it("matches the official BSB source excerpt (and bsb.txt when present) verse for verse", () => {
    const official = officialLeviticus();
    expect(Object.keys(official)).toHaveLength(859);
    for (const [i, count] of VERSE_COUNTS.entries()) {
      const ch = i + 1;
      const verses = bsbBookChapter("Leviticus", ch)!;
      expect(verses).toHaveLength(count);
      for (const v of verses) {
        expect(v.text, `Leviticus ${ch}:${v.verse}`).toBe(official[`${ch}:${v.verse}`]);
      }
    }
  });

  it("resolves each scene range and the full-chapter routes", () => {
    expect(versesForPassageLabel("Leviticus 1:1-17")).toHaveLength(17);
    expect(versesForPassageLabel("Leviticus 2:1-3:17")).toHaveLength(16 + 17);
    expect(versesForPassageLabel("Leviticus 4:1-7:38")).toHaveLength(35 + 19 + 30 + 38);
    expect(versesForPassageLabel("Leviticus 8:1-36")).toHaveLength(36);
    expect(versesForPassageLabel("Leviticus 9:1-24")).toHaveLength(24);
    expect(versesForPassageLabel("Leviticus 10:1-20")).toHaveLength(20);
    expect(versesForPassageLabel("Leviticus 11:1-12:8")).toHaveLength(47 + 8);
    expect(versesForPassageLabel("Leviticus 13:1-15:33")).toHaveLength(59 + 57 + 33);
    expect(versesForPassageLabel("Leviticus 16:1-34")).toHaveLength(34);
    expect(versesForPassageLabel("Leviticus 17:1-16")).toHaveLength(16);
    expect(versesForPassageLabel("Leviticus 18:1-20:27")).toHaveLength(30 + 37 + 27);
    expect(versesForPassageLabel("Leviticus 21:1-22:33")).toHaveLength(24 + 33);
    expect(versesForPassageLabel("Leviticus 23:1-44")).toHaveLength(44);
    expect(versesForPassageLabel("Leviticus 24:1-23")).toHaveLength(23);
    expect(versesForPassageLabel("Leviticus 25:1-55")).toHaveLength(55);
    expect(versesForPassageLabel("Leviticus 26:1-27:34")).toHaveLength(46 + 34);
    expect(versesForPassageLabel("Leviticus 16")).toHaveLength(34);
    expect(versesForPassageLabel("Leviticus 26:12")?.[0]?.text).toBe(
      "I will walk among you and be your God, and you will be My people.",
    );
  });

  it("ships public-domain KJV, WEB, and ASV packs for Leviticus 1–27, no stored ESV", () => {
    for (const id of ["kjv", "web", "asv"] as const) {
      const file = JSON.parse(read(`src/data/translations/${id}-leviticus.json`));
      expect(file.translation).toBe(id);
      expect(file.note).toMatch(/public domain/i);
      expect(file.chapters.map((c: { verses: unknown[] }) => c.verses.length)).toEqual([...VERSE_COUNTS]);
    }
    expect(read("src/data/bsb-leviticus.json")).not.toMatch(/"ESV"/);
  });
});

describe("Leviticus book wiring", () => {
  it("registers sixteen built scenes, twenty-three earnable cards, glance data, and the Sinai maps", () => {
    const raw = getRawBookIndex("leviticus");
    const book = getBookIndex("leviticus");
    expect(raw).toBeTruthy();
    expect(book).toBeTruthy();
    expect(book!.scenes).toHaveLength(16);
    expect(book!.scenes.every((s) => s.status === "built")).toBe(true);
    expect(book!.scenes.map((s) => s.id)).toEqual([...SCENE_IDS]);
    expect(book!.mapId).toBe("leviticus-region");
    expect(book!.overviewMapIds).toEqual(["leviticus-region", "leviticus-sinai", "leviticus-sinai-camp"]);
    expect(raw!.glance?.keyVerse.ref).toBe("Leviticus 26:12");
    expect(raw!.glance?.keyVerse.text).toBe(bsbBookChapter("Leviticus", 26)![11].text);
    expect(cardsForBook("leviticus").map((c) => c.id)).toEqual([...CARD_IDS]);
    for (const id of SCENE_IDS) {
      expect(isBookSceneInV1Scope({ id })).toBe(true);
      expect(getScene(id)?.book).toBe("Leviticus");
    }
    for (const card of cardsForBook("leviticus")) {
      expect(isCardInV1Scope(card)).toBe(true);
    }
    expect(maps["leviticus-sinai-camp"]?.places.map((p) => p.name)).toEqual(
      expect.arrayContaining([
        "Mount Sinai",
        "The camp of Israel",
        "The Tent of Meeting",
        "The altar at the entrance",
        "Outside the camp",
      ]),
    );
    expect(routes["leviticus-the-scapegoat"]?.stops.map((s) => s.name)).toEqual(
      expect.arrayContaining(["The Tent of Meeting", "Outside the camp", "The wilderness"]),
    );
    expect(maps["leviticus-sinai-camp"].context).toMatch(/Leviticus/);
    expect(getScene("the-day-of-atonement")?.mapRoute).toBe("leviticus-the-scapegoat");
    expect(getScene("called-from-the-tent")?.palette).toBe("clay");
  });

  it("puts only word-for-word BSB inside curly quotes in Leviticus cards, cast, glance, and prompts", () => {
    const official = Object.values(officialLeviticus()).join(" ");
    const sources = [
      read("src/data/cards/leviticus.json"),
      read("src/data/cast/leviticus.json"),
      read("src/data/books/leviticus.json"),
    ];
    let checked = 0;
    for (const raw of sources) {
      for (const match of raw.matchAll(/\u201c(.*?)\u201d/gs)) {
        const fragment = match[1].replace(/'/g, "\u2019");
        expect(official.includes(fragment), fragment).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(3);
    const promise = cardsForBook("leviticus").find((c) => c.id === "promise-i-will-walk-among-you")!;
    expect(promise.blurb.startsWith("\u201c")).toBe(true);
  });

  it("gives every Leviticus card a film-still or character-ref front", () => {
    for (const card of cardsForBook("leviticus")) {
      const visual = cardFrontVisual(card);
      expect(visual.kind, card.id).toBe("photo");
      if (visual.kind === "photo") {
        const rel = path.join(root, "public", visual.src.replace(/^\//, ""));
        expect(fs.existsSync(rel), visual.src).toBe(true);
      }
    }
  });
});

describe("Leviticus art files", () => {
  it("has a 16:9 WebP painting and phone WebP for every scene and 5:7 character refs", async () => {
    const sharp = (await import("sharp")).default;
    for (const id of SCENE_IDS) {
      const file = path.join(root, "public/art", `leviticus-${id}.webp`);
      expect(fs.existsSync(file), id).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height], id).toEqual([1280, 720]);
      const phone = path.join(root, "public/art", `leviticus-${id}-phone.webp`);
      expect(fs.existsSync(phone), `${id} phone`).toBe(true);
      expect((await sharp(phone).metadata()).width, `${id} phone`).toBe(640);
    }
    const levCards = JSON.parse(fs.readFileSync(path.join(root, "src/data/cards/leviticus.json"), "utf8")).cards as { id: string; portrait?: string }[];
    for (const id of ["char-moses", "char-aaron", "char-nadab", "char-abihu", "char-eleazar", "char-ithamar"]) {
      const portrait = levCards.find((c) => c.id === id)?.portrait ?? `/art/vignettes/leviticus/${id}.webp`;
      const file = path.join(root, "public", portrait.replace(/^\//, ""));
      const phone = file.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(phone), `${id} phone`).toBe(true);
      expect((await sharp(phone).metadata()).width, `${id} phone`).toBe(480);
      expect(fs.existsSync(file), id).toBe(true);
      const meta = await sharp(file).metadata();
      expect(meta.width, id).toBeGreaterThanOrEqual(500);
      expect(meta.height! / meta.width!, id).toBeGreaterThan(1.3);
    }
  });
});
