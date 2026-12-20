import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getScene, maps, routes } from "@/lib/content";
import { getBookIndex, getRawBookIndex, sceneNavigation } from "@/lib/books";
import {
  cardFrontVisual,
  cardsForScene,
  collectionCounts,
  completeScene,
  isCardUnlockable,
  visibleCardsForBook,
} from "@/lib/cards";
import { dashboardStats } from "@/lib/dashboard";
import { albumCardCounts } from "@/lib/cards";
import { reflectionPromptFor } from "@/lib/reflections";
import { BSB_GENESIS_CHAPTER_COUNTS, BSB_GENESIS_LAST_CHAPTER, versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { PD_TRANSLATION_IDS, pdChapter, versesForTranslation } from "@/lib/scripture/pdGenesis";
import { audioEntries, chapterAudioEntries, findAudioEntry } from "@/lib/speech/audioMap";
import { ESAU_LINE_TREE, JACOB_SONS_TREE, PARTIAL_CHAPTER_SCENES } from "@/lib/scenes/genesisExtras";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import narration from "@/data/narration-scripts/genesis-26-36.json";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const SCENES = {
  "the-promise-renewed": { passage: "Genesis 26:1-5", verses: 5, image: "/art/the-promise-renewed.webp" },
  "isaac-and-rebekah-at-gerar": { passage: "Genesis 26:6-11", verses: 6, image: "/art/isaac-and-rebekah-at-gerar.webp" },
  "isaac-and-the-wells": { passage: "Genesis 26:12-35", verses: 24, image: "/art/isaac-and-the-wells.webp" },
  "the-stolen-blessing": { passage: "Genesis 27:1-40", verses: 40, image: "/art/the-stolen-blessing.webp" },
  "jacob-flees": { passage: "Genesis 27:41-28:9", verses: 15, image: "/art/jacob-flees.webp", mapRoute: "beersheba-to-haran" },
  "the-dream-at-bethel": { passage: "Genesis 28:10-22", verses: 13, image: "/art/the-dream-at-bethel.webp" },
  "rachel-at-the-well": { passage: "Genesis 29:1-20", verses: 20, image: "/art/rachel-at-the-well.webp" },
  "it-was-leah": { passage: "Genesis 29:21-30", verses: 10, image: "/art/it-was-leah.webp" },
  "sons-in-paddan-aram": { passage: "Genesis 29:31-30:24", verses: 29, image: "/art/sons-in-paddan-aram.webp" },
  "jacobs-flocks": { passage: "Genesis 30:25-43", verses: 19, image: "/art/jacobs-flocks.webp" },
  "jacob-leaves-laban": { passage: "Genesis 31:1-21", verses: 21, image: "/art/jacob-leaves-laban.webp", mapRoute: "haran-to-peniel" },
  "covenant-at-mizpah": { passage: "Genesis 31:22-55", verses: 34, image: "/art/covenant-at-mizpah.webp" },
  "jacob-wrestles": { passage: "Genesis 32:1-32", verses: 32, image: "/art/jacob-wrestles.webp" },
  "brothers-reconcile": { passage: "Genesis 33:1-20", verses: 20, image: "/art/brothers-reconcile.webp" },
  "dinah-and-shechem": { passage: "Genesis 34:1-31", verses: 31, image: "/art/dinah-and-shechem.webp" },
  "return-to-bethel": { passage: "Genesis 35:1-15", verses: 15, image: "/art/return-to-bethel.webp" },
  "rachel-and-benjamin": { passage: "Genesis 35:16-21", verses: 6, image: "/art/rachel-and-benjamin.webp" },
  "reuben-and-bilhah": { passage: "Genesis 35:22", verses: 1, image: "/art/reuben-and-bilhah.webp" },
  "jacobs-twelve-sons": { passage: "Genesis 35:23-29", verses: 7, image: "/art/jacobs-twelve-sons.webp", visual: "family-tree" },
  "esaus-line": { passage: "Genesis 36:1-43", verses: 43, image: "/art/esaus-line.webp", visual: "family-tree" },
} as const;
type Gen2636Id = keyof typeof SCENES;
const IDS = Object.keys(SCENES) as Gen2636Id[];

const EXPECTED_CARDS: Record<Gen2636Id, string[]> = {
  "the-promise-renewed": [],
  "isaac-and-rebekah-at-gerar": [],
  "isaac-and-the-wells": ["moment-the-wells"],
  "the-stolen-blessing": ["char-jacob", "moment-the-blessing"],
  "jacob-flees": [],
  "the-dream-at-bethel": ["moment-jacobs-ladder", "place-bethel"],
  "rachel-at-the-well": ["char-laban", "char-rachel", "char-leah"],
  "it-was-leah": ["moment-it-was-leah"],
  "sons-in-paddan-aram": [],
  "jacobs-flocks": [],
  "jacob-leaves-laban": [],
  "covenant-at-mizpah": [],
  "jacob-wrestles": ["moment-wrestling-at-peniel", "promise-israel"],
  "brothers-reconcile": ["moment-brothers-reconcile"],
  "dinah-and-shechem": ["char-dinah", "moment-dinah"],
  "return-to-bethel": [],
  "rachel-and-benjamin": [],
  "reuben-and-bilhah": ["char-reuben"],
  "jacobs-twelve-sons": [],
  "esaus-line": [],
};

describe("Genesis 26–36 scenes", () => {
  it("builds playable scenes after Two Brothers, in story order, with clay art or trees", () => {
    expect(V1_SCENE_IDS[V1_SCENE_IDS.indexOf("two-brothers")]).toBe("two-brothers");
    expect(V1_SCENE_IDS.slice(V1_SCENE_IDS.indexOf("the-promise-renewed"), V1_SCENE_IDS.indexOf("esaus-line") + 1)).toEqual([...IDS]);
    for (const id of IDS) {
      const scene = getScene(id);
      const expected = SCENES[id];
      expect(scene, id).toBeDefined();
      expect(scene!.passage).toBe(expected.passage);
      expect(scene!.image).toBe(expected.image);
      expect(scene!.palette).toBe("clay");
      if ("visual" in expected) expect(scene!.visual).toBe(expected.visual);
      if ("mapRoute" in expected) expect(scene!.mapRoute).toBe(expected.mapRoute);
      const file = path.join(root, "public", expected.image);
      expect(fs.existsSync(file), expected.image).toBe(true);
      expect(versesForPassageLabel(expected.passage)).toHaveLength(expected.verses);
      if (!["jacob-wrestles", "brothers-reconcile", "dinah-and-shechem", "esaus-line"].includes(id)) {
        expect(PARTIAL_CHAPTER_SCENES[id]).toBe(expected.passage);
      } else {
        expect(PARTIAL_CHAPTER_SCENES[id]).toBeUndefined();
      }
    }
    expect(getScene("jacob-wrestles")!.title).toBe("Wrestling at Peniel");
  });

  it("includes chapter 34, the Gerar episode, and Reuben's sin, with no scene-level skips", () => {
    const raw = getRawBookIndex("genesis")!;
    expect(raw.scenes.some((s) => /34:/.test(s.reference) || s.title.toLowerCase().includes("dinah"))).toBe(true);
    expect(sceneNavigation("brothers-reconcile").next?.id).toBe("dinah-and-shechem");
    expect(sceneNavigation("dinah-and-shechem").next?.id).toBe("return-to-bethel");
    expect(sceneNavigation("rachel-and-benjamin").next?.id).toBe("reuben-and-bilhah");
    expect(sceneNavigation("reuben-and-bilhah").next?.id).toBe("jacobs-twelve-sons");
    expect(PARTIAL_CHAPTER_SCENES["the-promise-renewed"]).toBe("Genesis 26:1-5");
    expect(PARTIAL_CHAPTER_SCENES["isaac-and-rebekah-at-gerar"]).toBe("Genesis 26:6-11");
    expect(PARTIAL_CHAPTER_SCENES["isaac-and-the-wells"]).toBe("Genesis 26:12-35");
    expect(PARTIAL_CHAPTER_SCENES["return-to-bethel"]).toBe("Genesis 35:1-15");
    expect(PARTIAL_CHAPTER_SCENES["rachel-and-benjamin"]).toBe("Genesis 35:16-21");
    expect(PARTIAL_CHAPTER_SCENES["reuben-and-bilhah"]).toBe("Genesis 35:22");
    expect(PARTIAL_CHAPTER_SCENES["jacobs-twelve-sons"]).toBe("Genesis 35:23-29");
  });

  it("chains prev/next from Two Brothers through Esau's Line", () => {
    const chain = ["two-brothers", ...IDS];
    for (let i = 1; i < chain.length; i += 1) {
      const nav = sceneNavigation(chain[i]);
      expect(nav.prev?.id, chain[i]).toBe(chain[i - 1]);
      if (i < chain.length - 1) expect(nav.next?.id, chain[i]).toBe(chain[i + 1]);
      expect(nav.hub?.slug).toBe("genesis");
    }
    expect(sceneNavigation("two-brothers").next?.id).toBe("the-promise-renewed");
    expect(sceneNavigation("esaus-line").next?.id).toBe("joseph-to-egypt");
  });

  it("unlocks exactly its earnable cards when each scene is completed, each with painted card art", () => {
    let completed: string[] = [...V1_SCENE_IDS].slice(0, V1_SCENE_IDS.indexOf("the-promise-renewed"));
    for (const id of IDS) {
      const cards = cardsForScene(id, "genesis").filter((c) => !c.comingSoon);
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
    expect(counts).toMatchObject({ earned: 73, collectible: 91, comingSoon: 0, total: 91 });
  });

  it("computes dashboard totals from data when Genesis 1–50 is complete", () => {
    const listening = { scenesHeard: 0, minutes: 0, totalSeconds: 0 } as Parameters<typeof dashboardStats>[0]["listening"];
    const all = dashboardStats({ completedSceneIds: [...V1_SCENE_IDS], listening });
    expect([all.scenesDone, all.scenesTotal, all.cardsEarned, all.cardsTotal]).toEqual([V1_SCENE_IDS.length, V1_SCENE_IDS.length, 91, albumCardCounts([]).total]);
  });

  it("has a reflection prompt and a draft discussion prompt for each scene", () => {
    const book = getBookIndex("genesis")!;
    for (const id of IDS) {
      expect(reflectionPromptFor(id)?.prompt.length, id).toBeGreaterThan(10);
      const discussion = book.discussions.find((d) => d.sceneId === id);
      expect(discussion, id).toBeDefined();
      expect(discussion!.prompt.length, id).toBeGreaterThan(10);
    }
  });

  it("ships saved narration audio for every Genesis 26–36 scene", () => {
    for (const id of IDS) {
      const found = findAudioEntry(SCENES[id].passage);
      expect(found?.entry.id, id).toBe(id);
      expect(found && "file" in found.entry && found.entry.file, id).toMatch(/^\/audio\/genesis-.*\.m4a$/);
    }
    for (let ch = 26; ch <= 36; ch++) {
      expect(chapterAudioEntries.some((e) => e.id === `genesis-${ch}`), `Genesis ${ch}`).toBe(true);
    }
  });

  it("writes quote-stripped narration scripts at or under 5,000 characters", () => {
    expect(narration.scenes.map((s) => s.sceneId)).toEqual([...IDS]);
    let total = 0;
    for (const scene of narration.scenes) {
      expect(scene.characters.total, scene.sceneId).toBeLessThanOrEqual(5000);
      expect(scene.characters.total).toBe(scene.segments.reduce((n, seg) => n + seg.text.length, 0));
      total += scene.characters.total;
      for (const seg of scene.segments) {
        if (seg.quoted) {
          expect(seg.text.startsWith("\u201c") || seg.text.startsWith('"')).toBe(false);
          expect(seg.speaker).not.toBe("");
        }
      }
    }
    expect(total).toBe(45571);
    const wrestle = narration.scenes.find((s) => s.sceneId === "jacob-wrestles")!;
    expect(wrestle.speakers).toContain("the_man");
    expect(wrestle.segments.some((s) => s.quoted && s.speaker === "the_lord")).toBe(false);
  });

  it("reuses the existing wrestling painting and adds Beersheba–Haran and Haran–Peniel routes", () => {
    expect(getScene("jacob-wrestles")!.image).toBe("/art/jacob-wrestles.webp");
    const map = maps["ancient-near-east"];
    expect(map).toBeDefined();
    expect(map.places.some((p) => p.name === "Peniel")).toBe(true);
    expect(map.places.some((p) => p.name === "Mizpah (Gilead)")).toBe(true);
    expect(routes["beersheba-to-haran"]).toBeDefined();
    expect(routes["haran-to-peniel"]).toBeDefined();
    const book = getBookIndex("genesis")!;
    expect(book.overviewRouteIds).toEqual(["ur-to-haran", "haran-to-shechem", "beersheba-to-haran", "haran-to-peniel", "beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen"]);
  });

  it("draws Jacob's twelve sons and Esau's line as grouped family trees", () => {
    expect(JACOB_SONS_TREE.groups.map((g) => g.mother)).toEqual([
      "Leah",
      "Rachel",
      "Bilhah, who served Rachel",
      "Zilpah, who served Leah",
    ]);
    const sons = JACOB_SONS_TREE.groups.flatMap((g) => g.children);
    expect(sons).toHaveLength(12);
    expect(sons).toEqual(expect.arrayContaining(["Reuben", "Judah", "Joseph", "Benjamin", "Dan", "Gad"]));
    expect(ESAU_LINE_TREE.groups.length).toBeGreaterThanOrEqual(3);
    expect(read("src/components/scene/FamilyTree.tsx")).toContain('"jacobs-sons"');
    expect(read("src/components/scene/FamilyTree.tsx")).toContain('"esaus-line"');
  });

  it("bundles official BSB and public-domain KJV/WEB/ASV text for Genesis 26–36 (no ESV), including skipped chapter 34", () => {
    expect(BSB_GENESIS_LAST_CHAPTER).toBe(50);
    expect(BSB_GENESIS_CHAPTER_COUNTS[34]).toBe(31);
    expect(BSB_GENESIS_CHAPTER_COUNTS[36]).toBe(43);
    const bsb = JSON.parse(read("src/data/bsb-genesis-26-36.json"));
    expect(bsb.chapters.map((c: { chapter: number }) => c.chapter)).toEqual([26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]);
    expect(versesForPassageLabel("Genesis 34:1-31")).toHaveLength(31);
    expect(versesForPassageLabel("Genesis 36:20-43")).toHaveLength(24);
    for (const id of PD_TRANSLATION_IDS) {
      expect(pdChapter(id, 26)?.length).toBe(35);
      expect(pdChapter(id, 34)?.length).toBe(31);
      expect(pdChapter(id, 36)?.length).toBe(43);
      expect(versesForTranslation(id, "Genesis 32:22-32")?.length).toBe(11);
    }
    expect(JSON.parse(read("src/data/bsb-genesis-26-36.json"))._note).toMatch(/NOT ESV/);
    for (const f of fs.readdirSync(path.join(root, "src/data/translations"))) expect(f).not.toMatch(/esv/i);
  });

  it("logs every new Genesis 26–36 image in docs/art-provenance.md", () => {
    const provenance = read("docs/art-provenance.md");
    const files = [
      "the-promise-renewed.jpg",
      "isaac-and-the-wells.jpg",
      "the-stolen-blessing.jpg",
      "jacob-flees.jpg",
      "the-dream-at-bethel.jpg",
      "rachel-at-the-well.jpg",
      "sons-in-paddan-aram.jpg",
      "jacobs-flocks.jpg",
      "jacob-leaves-laban.jpg",
      "covenant-at-mizpah.jpg",
      "brothers-reconcile.jpg",
      "return-to-bethel.jpg",
      "rachel-and-benjamin.jpg",
      "jacobs-twelve-sons.jpg",
      "esaus-line.jpg",
    ];
    for (const file of files) expect(provenance, file).toContain(file);
    expect(provenance).toContain("jacob-wrestles.jpg");
  });
});
