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
  "to-moab",
  "ruths-vow",
  "return-to-bethlehem",
  "ruth-gleans",
  "boazs-kindness",
  "at-the-threshing-floor",
  "at-the-town-gate",
  "obed-is-born",
] as const;

const CARD_IDS = [
  "char-narrator-ruth",
  "char-the_lord-ruth",
  "char-naomi",
  "char-ruth",
  "char-boaz",
  "char-elimelech",
  "char-orpah",
  "char-obed",
  "moment-where-you-go",
  "moment-ruth-gleans",
  "moment-at-the-threshing-floor",
  "moment-the-sandal",
  "promise-a-redeemer",
  "place-bethlehem",
  "journey-moab-to-bethlehem",
] as const;

const OFFICIAL_PATHS = [
  path.join(root, "src/data/bsb-ruth-source.txt"),
  "/workspace/john-src/bsb.txt",
  "/tmp/bsb/bsb.txt",
];

function officialRuth(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of OFFICIAL_PATHS) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = /^(Ruth)\s+(\d+):(\d+)\t(.*)$/.exec(line.replace(/\r$/, ""));
      if (m) out[`${m[2]}:${m[3]}`] = m[4];
    }
    if (Object.keys(out).length === 85) return out;
  }
  return out;
}

describe("Ruth text: word-for-word official BSB", () => {
  it("records the official public-domain source and exact verse counts 22, 23, 18, 22", () => {
    expect(BSB_GENESIS_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
    const file = JSON.parse(read("src/data/bsb-ruth.json"));
    expect(file._source).toBe("https://bereanbible.com/bsb.txt");
    expect(file._note).toMatch(/public domain/i);
    expect(file.book).toBe("Ruth");
    expect(file.chapters.map((c: { chapter: number; verses: unknown[] }) => [c.chapter, c.verses.length])).toEqual([
      [1, 22],
      [2, 23],
      [3, 18],
      [4, 22],
    ]);
    for (const [ch, count] of [
      [1, 22],
      [2, 23],
      [3, 18],
      [4, 22],
    ] as const) {
      expect(bsbBookChapter("Ruth", ch)).toHaveLength(count);
    }
    expect(BUNDLED_BSB_BOOKS.Ruth).toMatchObject({ slug: "ruth", lastChapter: 4 });
    expect(bsbBookChapter("Ruth", 1)![0].text).toBe(
      "In the days when the judges ruled, there was a famine in the land. And a certain man from Bethlehem in Judah, with his wife and two sons, went to reside in the land of Moab.",
    );
  });

  it("matches the official BSB source excerpt (and bsb.txt when present) verse for verse", () => {
    const official = officialRuth();
    expect(Object.keys(official)).toHaveLength(85);
    for (const [ch, count] of [
      [1, 22],
      [2, 23],
      [3, 18],
      [4, 22],
    ] as const) {
      const verses = bsbBookChapter("Ruth", ch)!;
      expect(verses).toHaveLength(count);
      for (const v of verses) {
        expect(v.text, `Ruth ${ch}:${v.verse}`).toBe(official[`${ch}:${v.verse}`]);
      }
    }
  });

  it("resolves each scene range and the full-chapter routes", () => {
    expect(versesForPassageLabel("Ruth 1:1-5")).toHaveLength(5);
    expect(versesForPassageLabel("Ruth 1:6-18")).toHaveLength(13);
    expect(versesForPassageLabel("Ruth 1:19-22")).toHaveLength(4);
    expect(versesForPassageLabel("Ruth 2:1-13")).toHaveLength(13);
    expect(versesForPassageLabel("Ruth 2:14-23")).toHaveLength(10);
    expect(versesForPassageLabel("Ruth 3:1-18")).toHaveLength(18);
    expect(versesForPassageLabel("Ruth 3")).toHaveLength(18);
    expect(versesForPassageLabel("Ruth 4:1-12")).toHaveLength(12);
    expect(versesForPassageLabel("Ruth 4:13-22")).toHaveLength(10);
    expect(versesForPassageLabel("Ruth 1")).toHaveLength(22);
    expect(versesForPassageLabel("Ruth 1:16")?.[0]?.text).toMatch(/wherever you go, I will go/);
  });

  it("ships public-domain KJV, WEB, and ASV packs for Ruth 1–4, no stored ESV", () => {
    for (const id of ["kjv", "web", "asv"] as const) {
      const file = JSON.parse(read(`src/data/translations/${id}-ruth.json`));
      expect(file.translation).toBe(id);
      expect(file.note).toMatch(/public domain/i);
      expect(file.chapters.map((c: { verses: unknown[] }) => c.verses.length)).toEqual([22, 23, 18, 22]);
    }
    expect(read("src/data/bsb-ruth.json")).not.toMatch(/"ESV"/);
  });
});

describe("Ruth book wiring", () => {
  it("registers eight built scenes, fifteen earnable cards, glance data, and the Moab–Bethlehem maps", () => {
    const raw = getRawBookIndex("ruth");
    const book = getBookIndex("ruth");
    expect(raw).toBeTruthy();
    expect(book).toBeTruthy();
    expect(book!.scenes).toHaveLength(8);
    expect(book!.scenes.every((s) => s.status === "built")).toBe(true);
    expect(book!.scenes.map((s) => s.id)).toEqual([...SCENE_IDS]);
    expect(book!.mapId).toBe("ruth-region");
    expect(book!.overviewMapIds).toEqual(["ruth-region", "ruth-moab-bethlehem", "ruth-bethlehem"]);
    expect(raw!.glance?.keyVerse.ref).toBe("Ruth 1:16");
    expect(raw!.glance?.keyVerse.text).toBe(bsbBookChapter("Ruth", 1)![15].text);
    expect(cardsForBook("ruth").map((c) => c.id)).toEqual([...CARD_IDS]);
    for (const id of SCENE_IDS) {
      expect(isBookSceneInV1Scope({ id })).toBe(true);
      expect(getScene(id)?.book).toBe("Ruth");
    }
    for (const card of cardsForBook("ruth")) {
      expect(isCardInV1Scope(card)).toBe(true);
    }
    expect(maps["ruth-moab-bethlehem"]?.places.map((p) => p.name)).toEqual(
      expect.arrayContaining(["Bethlehem", "Fields of Moab", "Dead Sea"]),
    );
    expect(routes["ruth-moab-to-bethlehem"]?.stops.map((s) => s.name)).toEqual(
      expect.arrayContaining(["Fields of Moab", "Bethlehem"]),
    );
    expect(maps["ruth-bethlehem"].places.map((p) => p.name)).toEqual(
      expect.arrayContaining(["Bethlehem", "Boaz's field", "Threshing floor", "Town gate"]),
    );
    expect(maps["ruth-bethlehem"].context).toMatch(/Ruth/);
    expect(getScene("to-moab")?.mapRoute).toBe("ruth-moab-to-bethlehem");
    expect(getScene("at-the-threshing-floor")?.palette).toBe("night");
  });

  it("puts only word-for-word BSB inside curly quotes in Ruth cards, cast, glance, and prompts", () => {
    const official = Object.values(officialRuth()).join(" ");
    const sources = [
      read("src/data/cards/ruth.json"),
      read("src/data/cast/ruth.json"),
      read("src/data/books/ruth.json"),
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
    const promise = cardsForBook("ruth").find((c) => c.id === "promise-a-redeemer")!;
    expect(promise.blurb.startsWith("\u201c")).toBe(true);
  });

  it("gives every Ruth card a film-still or character-ref front", () => {
    for (const card of cardsForBook("ruth")) {
      const visual = cardFrontVisual(card);
      expect(visual.kind, card.id).toBe("photo");
      if (visual.kind === "photo") {
        const rel = path.join(root, "public", visual.src.replace(/^\//, ""));
        expect(fs.existsSync(rel), visual.src).toBe(true);
      }
    }
  });
});

describe("Ruth art files", () => {
  it("has a 16:9 painting for every scene and 5:7 character refs", async () => {
    const sharp = (await import("sharp")).default;
    for (const id of SCENE_IDS) {
      const file = path.join(root, "public/art", `ruth-${id}.jpg`);
      expect(fs.existsSync(file), id).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height], id).toEqual([1280, 720]);
    }
    for (const id of ["char-ruth", "char-naomi", "char-boaz", "char-elimelech", "char-orpah", "char-obed"]) {
      const file = path.join(root, "public/art/vignettes", `${id}.jpg`);
      expect(fs.existsSync(file), id).toBe(true);
      const meta = await sharp(file).metadata();
      expect(meta.width, id).toBeGreaterThanOrEqual(500);
      expect(meta.height! / meta.width!, id).toBeGreaterThan(1.3);
    }
  });
});
