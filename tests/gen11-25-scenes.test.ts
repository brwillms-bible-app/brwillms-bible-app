import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getScene, maps, routes } from "@/lib/content";
import { getBookIndex, getRawBookIndex, sceneNavigation } from "@/lib/books";
import {
  cardFrontVisual,
  cardState,
  cardsForScene,
  collectionCounts,
  completeScene,
  isCardUnlockable,
  visibleCardsForBook,
} from "@/lib/cards";
import { dashboardStats } from "@/lib/dashboard";
import { albumCardCounts } from "@/lib/cards";
import { reflectionPromptFor } from "@/lib/reflections";
import { BSB_GENESIS_CHAPTER_COUNTS, bsbGenesisChapter, versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { PD_TRANSLATION_IDS, pdChapter, versesForTranslation } from "@/lib/scripture/pdGenesis";
import { audioEntries, chapterAudioEntries, findAudioEntry, reconstructBsbText } from "@/lib/speech/audioMap";
import { PARTIAL_CHAPTER_SCENES, SHEM_LINE, TERAH_SONS } from "@/lib/scenes/genesisExtras";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import narration from "@/data/narration-scripts/genesis-11-25.json";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const SCENES = {
  "tower-of-babel": { passage: "Genesis 11:1-9", verses: 9, image: "/art/tower-of-babel.webp" },
  "shem-line": { passage: "Genesis 11:10-26", verses: 17, image: "/art/shem-line.webp", visual: "family-tree" },
  "ur-to-haran": { passage: "Genesis 11:27-32", verses: 6, image: "/art/ur-to-haran.webp", mapRoute: "ur-to-haran" },
  "abram-called": { passage: "Genesis 12:1-9", verses: 9, image: "/art/genesis-12.webp", mapRoute: "haran-to-shechem" },
  "abram-in-egypt": { passage: "Genesis 12:10-20", verses: 11, image: "/art/abram-in-egypt.webp" },
  "abram-lot-separate": { passage: "Genesis 13:1-18", verses: 18, image: "/art/abram-lot-separate.webp" },
  "melchizedek-blesses": { passage: "Genesis 14:1-24", verses: 24, image: "/art/melchizedek-blesses.webp" },
  "covenant-promise": { passage: "Genesis 15:1-21", verses: 21, image: "/art/covenant-promise.webp" },
  "hagar-god-who-sees": { passage: "Genesis 16:1-16", verses: 16, image: "/art/hagar-god-who-sees.webp" },
  "a-new-name": { passage: "Genesis 17:1-14", verses: 14, image: "/art/a-new-name.webp" },
  "promise-of-isaac": { passage: "Genesis 17:15-27", verses: 13, image: "/art/promise-of-isaac.webp" },
  "visitors-at-the-tent": { passage: "Genesis 18:1-33", verses: 33, image: "/art/visitors-at-the-tent.webp" },
  "the-mob-at-lots-door": { passage: "Genesis 19:1-11", verses: 11, image: "/art/the-mob-at-lots-door.webp" },
  "lot-flees-sodom": { passage: "Genesis 19:12-29", verses: 18, image: "/art/lot-flees-sodom.webp" },
  "lot-in-the-cave": { passage: "Genesis 19:30-38", verses: 9, image: "/art/lot-in-the-cave.webp" },
  "abimelech-and-abraham": { passage: "Genesis 20:1-18", verses: 18, image: "/art/abimelech-and-abraham.webp" },
  "the-promised-son": { passage: "Genesis 21:1-34", verses: 34, image: "/art/the-promised-son.webp" },
  "binding-of-isaac": { passage: "Genesis 22:1-24", verses: 24, image: "/art/binding-of-isaac.webp" },
  "burial-at-machpelah": { passage: "Genesis 23:1-20", verses: 20, image: "/art/burial-at-machpelah.webp" },
  "rebekah-at-the-well": { passage: "Genesis 24:1-28", verses: 28, image: "/art/rebekah-at-the-well.webp" },
  "rebekah-goes-to-isaac": { passage: "Genesis 24:29-67", verses: 39, image: "/art/rebekah-goes-to-isaac.webp" },
  "abrahams-rest": { passage: "Genesis 25:1-18", verses: 18, image: "/art/abrahams-rest.webp" },
  "two-brothers": { passage: "Genesis 25:19-34", verses: 16, image: "/art/two-brothers.webp" },
} as const;
type Gen1125Id = keyof typeof SCENES;
const IDS = Object.keys(SCENES) as Gen1125Id[];

const EXPECTED_CARDS: Record<Gen1125Id, string[]> = {
  "tower-of-babel": ["place-babel"],
  "shem-line": [],
  "ur-to-haran": ["char-terah"],
  "abram-called": ["char-abram", "char-sarai", "char-lot", "journey-haran-to-canaan", "promise-bless-all-families"],
  "abram-in-egypt": ["char-pharaoh"],
  "abram-lot-separate": ["moment-lot-chooses"],
  "melchizedek-blesses": ["moment-bread-and-wine"],
  "covenant-promise": ["promise-covenant-with-abram"],
  "hagar-god-who-sees": ["char-hagar", "moment-the-god-who-sees"],
  "a-new-name": ["promise-a-new-name"],
  "promise-of-isaac": ["char-isaac"],
  "visitors-at-the-tent": ["moment-sarah-laughs"],
  "the-mob-at-lots-door": ["moment-the-blinding"],
  "lot-flees-sodom": ["moment-lot-flees"],
  "lot-in-the-cave": ["moment-lot-in-the-cave"],
  "abimelech-and-abraham": ["char-abimelech"],
  "the-promised-son": [],
  "binding-of-isaac": ["moment-god-provides"],
  "burial-at-machpelah": [],
  "rebekah-at-the-well": ["char-rebekah"],
  "rebekah-goes-to-isaac": [],
  "abrahams-rest": [],
  "two-brothers": ["char-esau", "moment-the-birthright"],
};

describe("Genesis 11–25 scenes", () => {
  it("are built playable scenes with art, BSB text, and the expected palette", () => {
    const raw = getRawBookIndex("genesis")!;
    for (const id of IDS) {
      const want = SCENES[id];
      const scene = getScene(id);
      expect(scene, id).toBeDefined();
      expect(scene!.passage).toBe(want.passage);
      expect(scene!.image).toBe(want.image);
      expect(scene!.palette).toBe(id === "tower-of-babel" || id === "shem-line" ? "eden" : "clay");
      expect(scene!.visual).toBe("visual" in want ? want.visual : undefined);
      expect(fs.existsSync(path.join(root, "public", scene!.image ?? "")), scene!.image).toBe(true);
      const entry = raw.scenes.find((s) => s.id === id)!;
      expect(entry.status).toBe("built");
      expect(entry.reference).toBe(want.passage);
      expect(entry.thumbnail).toBe(scene!.image);
      const verses = versesForPassageLabel(want.passage);
      expect(verses, id).toHaveLength(want.verses);
      expect(verses!.every((v) => !/Placeholder/.test(v.text))).toBe(true);
    }
    expect(routes["ur-to-haran"]?.stops.length).toBeGreaterThanOrEqual(2);
    expect(getScene("ur-to-haran")!.mapRoute).toBe("ur-to-haran");
    expect(maps["ancient-near-east"]?.places.some((p) => p.name === "Ur")).toBe(true);
  });

  it("includes circumcision, the Sodom door and cave, and chapter 20 in scene ranges", () => {
    expect(PARTIAL_CHAPTER_SCENES["a-new-name"]).toBe("Genesis 17:1-14");
    expect(PARTIAL_CHAPTER_SCENES["promise-of-isaac"]).toBe("Genesis 17:15-27");
    expect(PARTIAL_CHAPTER_SCENES["the-mob-at-lots-door"]).toBe("Genesis 19:1-11");
    expect(PARTIAL_CHAPTER_SCENES["lot-flees-sodom"]).toBe("Genesis 19:12-29");
    expect(PARTIAL_CHAPTER_SCENES["lot-in-the-cave"]).toBe("Genesis 19:30-38");
    expect(PARTIAL_CHAPTER_SCENES["binding-of-isaac"]).toBeUndefined();
    expect(PARTIAL_CHAPTER_SCENES["the-promised-son"]).toBeUndefined();
    const covenant = versesForPassageLabel("Genesis 17:1-14")!;
    expect(covenant.some((v) => /circumcis/i.test(v.text))).toBe(true);
    expect(getBookIndex("genesis")!.scenes.some((s) => s.reference.startsWith("Genesis 20"))).toBe(true);
    expect(getScene("the-mob-at-lots-door")).toBeDefined();
    expect(getScene("lot-in-the-cave")).toBeDefined();
    expect(getScene("abimelech-and-abraham")!.passage).toBe("Genesis 20:1-18");
  });

  it("chains prev/next from the Table of Nations through Two Brothers, including chapter 20", () => {
    const chain = ["table-of-nations", ...IDS];
    for (let i = 1; i < chain.length; i += 1) {
      const nav = sceneNavigation(chain[i]);
      expect(nav.prev?.id, chain[i]).toBe(chain[i - 1]);
      if (i < chain.length - 1) expect(nav.next?.id, chain[i]).toBe(chain[i + 1]);
      expect(nav.hub?.slug).toBe("genesis");
    }
    expect(sceneNavigation("lot-flees-sodom").next?.id).toBe("lot-in-the-cave");
    expect(sceneNavigation("abimelech-and-abraham").next?.id).toBe("the-promised-son");
    expect(sceneNavigation("two-brothers").next?.id).toBe("the-promise-renewed");
  });

  it("unlocks exactly its cards when each scene is completed, each with painted card art", () => {
    let completed: string[] = [...V1_SCENE_IDS].slice(0, V1_SCENE_IDS.indexOf("tower-of-babel"));
    for (const id of IDS) {
      const cards = cardsForScene(id, "genesis");
      expect(cards.map((c) => c.id).sort(), id).toEqual([...EXPECTED_CARDS[id]].sort());
      expect(cards.every((c) => isCardUnlockable(c) && !c.comingSoon)).toBe(true);
      const result = completeScene(completed, id, "genesis");
      expect(result.newlyUnlocked.map((c) => c.id).sort()).toEqual(
        EXPECTED_CARDS[id].filter((cid) => !cid.startsWith("promise-")).sort(),
      );
      completed = result.completedSceneIds;
      for (const card of cards) {
        const front = cardFrontVisual(card);
        expect(front.kind, card.id).toBe("photo");
        if (front.kind === "photo") expect(fs.existsSync(path.join(root, "public", front.src)), front.src).toBe(true);
      }
    }
    const counts = collectionCounts(visibleCardsForBook("genesis"), completed);
    expect(counts).toMatchObject({ earned: 59, collectible: 93, comingSoon: 0, total: 93 });
  });

  it("computes dashboard totals from data when Genesis 1–25 is complete", () => {
    const listening = { scenesHeard: 0, minutes: 0, totalSeconds: 0 } as Parameters<typeof dashboardStats>[0]["listening"];
    const through25 = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, V1_SCENE_IDS.indexOf("the-promise-renewed")), listening });
    expect([through25.scenesDone, through25.scenesTotal, through25.cardsEarned, through25.cardsTotal]).toEqual([38, V1_SCENE_IDS.length, 59, albumCardCounts([]).total]);
  });

  it("has a reflection prompt and a draft discussion prompt for each scene", () => {
    const book = getBookIndex("genesis")!;
    for (const id of IDS) {
      expect(reflectionPromptFor(id)?.prompt.length, id).toBeGreaterThan(10);
      expect(book.discussions.some((d) => d.sceneId === id && d.draft)).toBe(true);
    }
  });

  it("ships saved narration audio for every Genesis 11–25 scene, reusing Genesis 12:1-9", () => {
    for (const id of IDS) {
      const found = findAudioEntry(SCENES[id].passage);
      expect(found, id).toBeDefined();
      expect(found && "file" in found.entry && found.entry.file, id).toMatch(/^\/audio\/genesis-.*\.m4a$/);
    }
    expect(findAudioEntry(SCENES["abram-called"].passage)?.entry.id).toBe("genesis-12");
    const files = fs.readdirSync(path.join(root, "public/audio"));
    expect(files).toContain("genesis-12-1-9.m4a");
  });

  it("marks speaker lines in official BSB scripts and stays at or under 5000 characters per scene", () => {
    const scripts = narration.scenes;
    expect(scripts.map((s) => s.sceneId)).toEqual(IDS.filter((id) => id !== "abram-called"));
    for (const script of scripts) {
      const segs = script.segments as Parameters<typeof reconstructBsbText>[0];
      expect(script.passage).toBe(SCENES[script.sceneId as Gen1125Id].passage);
      expect(reconstructBsbText(segs)).toBe(versesForPassageLabel(script.passage)!.map((v) => v.text).join(" "));
      expect(script.characters.total).toBeLessThanOrEqual(5000);
    }
    expect(scripts.find((s) => s.sceneId === "tower-of-babel")!.speakers).toEqual(
      expect.arrayContaining(["narrator", "the_lord", "people_of_babel"]),
    );
    expect(scripts.find((s) => s.sceneId === "covenant-promise")!.speakers).toEqual(
      expect.arrayContaining(["narrator", "the_lord", "abram"]),
    );
  });

  it("draws Shem's line as a family tree whose ages match the BSB text", () => {
    const ch11 = bsbGenesisChapter(11)!;
    const text = (ref: string) => {
      const m = ref.match(/11:(\d+)(?:-(\d+))?/)!;
      const a = Number(m[1]);
      const b = Number(m[2] ?? m[1]);
      return ch11.filter((v) => v.verse >= a && v.verse <= b).map((v) => v.text).join(" ");
    };
    expect(SHEM_LINE.map((p) => p.name)).toEqual([
      "Shem", "Arphaxad", "Shelah", "Eber", "Peleg", "Reu", "Serug", "Nahor", "Terah",
    ]);
    for (const person of SHEM_LINE) {
      const t = text(person.refs);
      if (person.name === "Terah") {
        expect(t).toContain("70 years old");
        continue;
      }
      expect(t, person.name).toMatch(new RegExp(`${person.fatherAt} years old`));
      if (person.yearsAfter) expect(t, person.name).toContain(`lived ${person.yearsAfter} years`);
    }
    expect(TERAH_SONS).toEqual(["Abram", "Nahor", "Haran"]);
  });

  it("bundles official BSB and public-domain KJV/WEB/ASV text for Genesis 11–25 (no ESV)", () => {
    const bsb = JSON.parse(read("src/data/bsb-genesis-11-25.json"));
    expect(bsb._source).toBe("https://bereanbible.com/bsb.txt");
    expect(bsb._note).toMatch(/public domain/i);
    expect(bsb._note).toMatch(/NOT ESV/);
    for (let ch = 11; ch <= 25; ch += 1) {
      const count = BSB_GENESIS_CHAPTER_COUNTS[ch as keyof typeof BSB_GENESIS_CHAPTER_COUNTS];
      expect(bsbGenesisChapter(ch), `bsb ${ch}`).toHaveLength(count);
      for (const tr of PD_TRANSLATION_IDS) {
        expect(pdChapter(tr, ch), `${tr} ${ch}`).toHaveLength(count);
        expect(versesForTranslation(tr, `Genesis ${ch}:1-3`)).toHaveLength(3);
      }
    }
    expect(bsbGenesisChapter(11)![0].text).toMatch(/whole world had one language/i);
    for (const f of fs.readdirSync(path.join(root, "src/data/translations"))) expect(f).not.toMatch(/esv/i);
  });

  it("logs every new Genesis 11–25 image in docs/art-provenance.md", () => {
    const doc = read("docs/art-provenance.md");
    const files = [
      "shem-line.jpg", "ur-to-haran.jpg", "abram-in-egypt.jpg", "abram-lot-separate.jpg",
      "melchizedek-blesses.jpg", "hagar-god-who-sees.jpg", "a-new-name.jpg", "promise-of-isaac.jpg",
      "visitors-at-the-tent.jpg", "lot-flees-sodom.jpg", "the-promised-son.jpg", "burial-at-machpelah.jpg",
      "rebekah-at-the-well.jpg", "rebekah-goes-to-isaac.jpg", "abrahams-rest.jpg", "two-brothers.jpg",
      "moment-lot-chooses.jpg", "moment-bread-and-wine.jpg", "char-hagar.jpg", "moment-the-god-who-sees.jpg",
      "promise-a-new-name.jpg", "moment-sarah-laughs.jpg", "moment-lot-flees.jpg", "moment-the-birthright.jpg",
    ];
    for (const f of files) expect(doc, f).toContain(f);
  });
});
