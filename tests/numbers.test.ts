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
import { cardsForBook } from "@/lib/cards";
import { getScene, maps, routes } from "@/lib/content";
import { isCardInV1Scope, isBookSceneInV1Scope } from "@/lib/v1Scope";
import { OT_REGISTRY } from "@/lib/otRegistry";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

/** Numbers stays in the repo from restore-deuteronomy-art but is not enabled on this preview. */
const NUMBERS_ENABLED = OT_REGISTRY.some((b) => b.slug === "numbers");

const SCENE_IDS = [
  "the-census-at-sinai",
  "levites-set-apart",
  "the-camp-of-israel",
  "the-levites-at-sinai",
  "the-firstborn-redeemed",
  "duties-of-the-levites",
  "the-levite-workforce",
  "put-out-of-the-camp",
  "the-test-of-unfaithfulness",
  "the-nazirite-vow",
  "the-aaronic-blessing",
  "wagons-for-the-tabernacle",
  "the-leaders-offerings-days-1-6",
  "the-leaders-offerings-days-7-12",
  "the-lampstand-and-the-levites",
  "the-second-passover",
  "the-cloud-over-the-tabernacle",
  "the-silver-trumpets",
  "israel-sets-out",
  "fire-at-taberah",
  "the-seventy-and-the-quail",
  "miriam-and-aaron",
  "the-twelve-spies",
  "the-people-rebel",
  "forty-years-decreed",
  "offerings-and-unintentional-sin",
  "the-sabbath-and-the-tassels",
  "korahs-rebellion",
  "aaron-stands-between",
  "aarons-staff-buds",
  "the-priests-share",
  "the-levites-tithe",
  "the-red-heifer",
  "water-at-meribah",
  "edom-refuses-passage",
  "aaron-dies",
  "the-bronze-serpent",
  "the-song-of-the-well",
  "sihon-and-og",
  "balak-summons-balaam",
  "balaams-donkey",
  "balaams-first-oracles",
  "a-star-out-of-jacob",
  "baal-of-peor",
  "the-second-census",
  "the-old-generation-is-gone",
  "the-daughters-of-zelophehad",
  "joshua-is-appointed",
  "the-appointed-offerings",
  "offerings-for-the-feasts",
  "vows",
  "war-with-midian",
  "the-spoils-of-midian",
  "reuben-and-gad",
  "settled-east-of-the-jordan",
  "stages-in-the-wilderness",
  "drive-out-the-inhabitants",
  "boundaries-of-the-land",
  "cities-of-refuge",
  "zelophehads-daughters-marry"
] as const;

const CARD_IDS = [
  "char-narrator",
  "char-the_lord",
  "char-moses",
  "char-aaron",
  "char-miriam",
  "char-joshua",
  "char-caleb",
  "char-eleazar",
  "char-phinehas",
  "char-korah",
  "char-balaam",
  "char-balak",
  "char-daughters-of-zelophehad",
  "char-hobab",
  "moment-the-census-begins",
  "moment-the-camp-by-standards",
  "moment-wagons-for-the-levites",
  "moment-the-lampstand",
  "moment-the-cloud-lifts",
  "moment-the-silver-trumpets",
  "moment-fire-at-taberah",
  "moment-the-spirit-on-the-seventy",
  "moment-the-quail",
  "moment-miriam-shut-out",
  "moment-the-cluster-of-grapes",
  "moment-the-people-weep",
  "moment-the-ground-opens",
  "moment-aarons-censer",
  "moment-aarons-staff-buds",
  "moment-moses-strikes-the-rock",
  "moment-the-bronze-serpent",
  "moment-the-song-of-the-well",
  "moment-balaams-donkey",
  "moment-the-star-oracle",
  "moment-phinehas-at-peor",
  "moment-zelophehads-daughters",
  "moment-moses-lays-hands-on-joshua",
  "moment-the-leaders-offerings",
  "moment-the-second-census",
  "moment-midiants-offering",
  "moment-cities-of-refuge",
  "moment-the-nazirite-vow",
  "moment-the-red-heifer",
  "moment-edom-refuses",
  "moment-sihon-and-og",
  "moment-the-sabbath-and-the-tassels",
  "place-wilderness-of-sinai",
  "place-kadesh-barnea",
  "place-meribah",
  "place-mount-hor",
  "place-plains-of-moab",
  "place-heshbon",
  "place-bashan",
  "place-peor-shittim",
  "place-wilderness-of-paran",
  "place-cities-of-refuge",
  "journey-departure-from-sinai",
  "journey-forty-years",
  "journey-around-edom",
  "journey-transjordan-campaign",
  "journey-the-stages",
  "promise-the-aaronic-blessing",
  "promise-the-levites-belong",
  "promise-the-firstborn-redeemed",
  "promise-i-am-the-lord-your-god",
  "promise-slow-to-anger",
  "promise-look-and-live",
  "promise-god-is-not-a-man",
  "promise-a-star-out-of-jacob",
  "promise-covenant-of-peace",
  "promise-the-land-as-inheritance",
  "promise-joshua-will-lead",
  "promise-the-cloud-as-presence",
  "promise-my-servant-caleb",
  "promise-as-i-live",
  "promise-daughters-inherit",
  "promise-the-lord-is-with-them",
  "promise-not-one-word-fails"
] as const;

const VERSE_COUNTS = [54, 34, 51, 49, 31, 27, 89, 26, 23, 36, 35, 16, 33, 45, 41, 50, 13, 32, 22, 29, 35, 41, 30, 25, 18, 65, 23, 31, 40, 16, 54, 42, 56, 29, 34, 13] as const;

const OFFICIAL_PATHS = [
  path.join(root, "src/data/bsb-numbers-source.txt"),
  path.join(root, "tests/fixtures/bsb-numbers-source.tsv"),
  "/workspace/bsb-source/bsb.txt",
];

function officialNumbers(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of OFFICIAL_PATHS) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = /^(Numbers)\s+(\d+):(\d+)\t(.*)$/.exec(line.replace(/\r$/, ""));
      if (m) out[`${m[2]}:${m[3]}`] = m[4];
    }
    if (Object.keys(out).length === 1288) return out;
  }
  return out;
}

describe.skipIf(!NUMBERS_ENABLED)("Numbers text: word-for-word official BSB", () => {
  it("records the official public-domain source and exact verse counts for all 36 chapters", () => {
    expect(BSB_GENESIS_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
    const file = JSON.parse(read("src/data/bsb-numbers.json"));
    expect(file._source).toBe("https://bereanbible.com/bsb.txt");
    expect(file._note).toMatch(/public domain/i);
    expect(file.book).toBe("Numbers");
    expect(file.chapters.map((c: { chapter: number; verses: unknown[] }) => [c.chapter, c.verses.length])).toEqual(
      VERSE_COUNTS.map((count, i) => [i + 1, count]),
    );
    for (const [i, count] of VERSE_COUNTS.entries()) {
      expect(bsbBookChapter("Numbers", i + 1)).toHaveLength(count);
    }
    expect(BUNDLED_BSB_BOOKS.Numbers).toMatchObject({ slug: "numbers", lastChapter: 36 });
    expect(bsbBookChapter("Numbers", 1)![0].text).toBe(
      "On the first day of the second month of the second year after the Israelites had come out of the land of Egypt, the LORD spoke to Moses in the Tent of Meeting in the Wilderness of Sinai. He said:",
    );
    const concat = (file.chapters as { verses: { text: string }[] }[])
      .flatMap((c) => c.verses.map((v) => v.text))
      .join("").length;
    expect(concat).toBe(152460);
  });

  it("matches the official BSB source excerpt (and bsb.txt when present) verse for verse", () => {
    const official = officialNumbers();
    expect(Object.keys(official)).toHaveLength(1288);
    for (const [i, count] of VERSE_COUNTS.entries()) {
      const ch = i + 1;
      const verses = bsbBookChapter("Numbers", ch)!;
      expect(verses).toHaveLength(count);
      for (const v of verses) {
        expect(v.text, `Numbers ${ch}:${v.verse}`).toBe(official[`${ch}:${v.verse}`]);
      }
    }
  });

  it("resolves each scene range and the glance key verse", () => {
    expect(versesForPassageLabel("Numbers 1:1-46")).toHaveLength(46);
    expect(versesForPassageLabel("Numbers 1:47-54")).toHaveLength(8);
    expect(versesForPassageLabel("Numbers 6:22-27")).toHaveLength(6);
    expect(versesForPassageLabel("Numbers 7:10-47")).toHaveLength(38);
    expect(versesForPassageLabel("Numbers 7:48-89")).toHaveLength(42);
    expect(versesForPassageLabel("Numbers 16:1-35")).toHaveLength(35);
    expect(versesForPassageLabel("Numbers 26:1-51")).toHaveLength(51);
    expect(versesForPassageLabel("Numbers 26:52-65")).toHaveLength(14);
    expect(versesForPassageLabel("Numbers 31:1-24")).toHaveLength(24);
    expect(versesForPassageLabel("Numbers 31:25-54")).toHaveLength(30);
    expect(versesForPassageLabel("Numbers 33:1-49")).toHaveLength(49);
    expect(versesForPassageLabel("Numbers 36")).toHaveLength(13);
    expect(versesForPassageLabel("Numbers 23:19")?.[0]?.text).toBe(
      "God is not a man, that He should lie, or a son of man, that He should change His mind. Does He speak and not act? Does He promise and not fulfill?",
    );
  });
});

describe.skipIf(!NUMBERS_ENABLED)("Numbers book wiring", () => {
  it("is present in data and stays disabled on this preview unless Numbers is enabled", () => {
    if (!NUMBERS_ENABLED) {
      expect(OT_REGISTRY.map((b) => b.slug)).not.toContain("numbers");
      expect(getRawBookIndex("numbers")).toBeUndefined();
      return;
    }
    expect(OT_REGISTRY.map((b) => b.slug)).toContain("numbers");
    const raw = getRawBookIndex("numbers");
    const book = getBookIndex("numbers");
    expect(raw).toBeTruthy();
    expect(book).toBeTruthy();
    expect(book!.scenes).toHaveLength(60);
    expect(book!.scenes.every((s) => s.status === "built")).toBe(true);
    expect(book!.scenes.map((s) => s.id)).toEqual([...SCENE_IDS]);
    expect(book!.mapId).toBe("numbers-wilderness");
    expect(book!.overviewMapIds).toEqual([
      "numbers-wilderness",
      "numbers-sinai-camp",
      "numbers-transjordan",
      "numbers-promised-land",
    ]);
    expect(raw!.glance?.title.startsWith("Numbers, ")).toBe(true);
    expect(raw!.glance?.keyVerse.ref).toBe("Numbers 23:19");
    expect(raw!.glance?.keyVerse.text).toBe(bsbBookChapter("Numbers", 23)![18].text);
    expect(raw!.glance?.who).toEqual([
      "Moses", "Aaron", "Miriam", "Joshua", "Caleb", "Eleazar", "Phinehas", "Balaam",
    ]);
    expect(cardsForBook("numbers").map((c) => c.id)).toEqual([...CARD_IDS]);
    for (const id of SCENE_IDS) {
      expect(isBookSceneInV1Scope({ id })).toBe(true);
      expect(getScene(id)?.book).toBe("Numbers");
    }
    for (const card of cardsForBook("numbers")) {
      expect(isCardInV1Scope(card)).toBe(true);
    }
    for (const id of ["numbers-wilderness", "numbers-sinai-camp", "numbers-transjordan", "numbers-promised-land"]) {
      expect(maps[id], id).toBeTruthy();
    }
    for (const id of [
      "numbers-departure-from-sinai",
      "numbers-forty-years",
      "numbers-around-edom",
      "numbers-transjordan-campaign",
      "numbers-the-stages",
      "numbers-midian-raid",
    ]) {
      expect(routes[id], id).toBeTruthy();
    }
    expect(book!.media?.some((m) => m.kind === "diagram")).toBe(false);
  });

  it("every scene painting and card portrait is on disk", () => {
    const book = JSON.parse(read("src/data/books/numbers.json"));
    const cards = JSON.parse(read("src/data/cards/numbers.json")).cards as { id: string; portrait?: string }[];
    const scripts = JSON.parse(read("src/data/narration-scripts/numbers.json")).scenes as { sceneId: string }[];
    expect(scripts.map((s) => s.sceneId)).toEqual([...SCENE_IDS]);
    for (const s of book.scenes as { id: string; status: string; thumbnail: string }[]) {
      expect(s.status, s.id).toBe("built");
      expect(fs.existsSync(path.join(root, "public", s.thumbnail.replace(/^\//, ""))), s.thumbnail).toBe(true);
    }
    for (const c of cards) {
      expect(c.portrait, c.id).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", c.portrait!.replace(/^\//, ""))), c.portrait).toBe(true);
    }
  });
});
