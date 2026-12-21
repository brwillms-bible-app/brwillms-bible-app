import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getScene, maps } from "@/lib/content";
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
import { audioEntries, chapterAudioEntries, findAudioEntry, findChapterAudio, reconstructBsbText } from "@/lib/speech/audioMap";
import { GENESIS_10_REGIONS, GENESIS_5_LINE, NOAH_SONS, PARTIAL_CHAPTER_SCENES } from "@/lib/scenes/genesisExtras";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import narration from "@/data/narration-scripts/genesis-4-10.json";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const SCENES = {
  "cain-and-abel": { passage: "Genesis 4:1-26", verses: 26, image: "/art/cain-and-abel.webp" },
  "adam-to-noah": { passage: "Genesis 5:1-32", verses: 32, image: "/art/adam-to-noah.webp", visual: "family-tree" },
  "building-the-ark": { passage: "Genesis 6:1-22", verses: 22, image: "/art/building-the-ark.webp" },
  "the-flood": { passage: "Genesis 7:1-24", verses: 24, image: "/art/the-flood.webp" },
  "dove-and-altar": { passage: "Genesis 8:1-22", verses: 22, image: "/art/dove-and-altar.webp" },
  "rainbow-covenant": { passage: "Genesis 9:1-17", verses: 17, image: "/art/rainbow-covenant.webp" },
  "noahs-drunkenness": { passage: "Genesis 9:18-29", verses: 12, image: "/art/noahs-drunkenness.webp" },
  "table-of-nations": { passage: "Genesis 10:1-32", verses: 32, image: "/art/table-of-nations.webp", visual: "nations-map" },
} as const;
type Gen410Id = keyof typeof SCENES;
const IDS = Object.keys(SCENES) as Gen410Id[];

const EXPECTED_CARDS: Record<Gen410Id, string[]> = {
  "cain-and-abel": ["char-cain", "char-abel", "moment-the-two-offerings", "moment-the-mark-of-cain"],
  "adam-to-noah": ["char-noah", "moment-enoch-walked-with-god"],
  "building-the-ark": ["place-the-ark"],
  "the-flood": ["moment-two-by-two", "moment-the-flood"],
  "dove-and-altar": ["moment-the-dove-and-olive-leaf"],
  "rainbow-covenant": ["promise-rainbow"],
  "noahs-drunkenness": ["moment-the-cloak"],
  "table-of-nations": ["place-the-nations"],
};

describe("Genesis 4–10 scenes", () => {
  it("are built playable scenes with art, BSB text, the primeval timeline, and the eden palette", () => {
    const raw = getRawBookIndex("genesis")!;
    for (const id of IDS) {
      const want = SCENES[id];
      const scene = getScene(id);
      expect(scene, id).toBeDefined();
      expect(scene!.passage).toBe(want.passage);
      expect(scene!.image).toBe(want.image);
      expect(scene!.palette).toBe("eden");
      expect(scene!.visual).toBe("visual" in want ? want.visual : undefined);
      expect(fs.existsSync(path.join(root, "public", scene!.image ?? "")), scene!.image).toBe(true);
      const entry = raw.scenes.find((s) => s.id === id)!;
      expect(entry.status).toBe("built");
      expect(entry.reference).toBe(want.passage);
      expect(entry.thumbnail).toBe(scene!.image);
      expect(entry.timelineId).toBe("primeval");
      const verses = versesForPassageLabel(want.passage);
      expect(verses, id).toHaveLength(want.verses);
      expect(verses!.every((v) => !/Placeholder/.test(v.text))).toBe(true);
    }
    expect(maps["table-of-nations"]?.places.length).toBeGreaterThanOrEqual(9);
    expect(getScene("table-of-nations")!.mapId).toBe("table-of-nations");
  });

  it("covers Genesis 9:1-17 in the rainbow scene; 9:18-29 has its own scene", () => {
    const verses = versesForPassageLabel(getScene("rainbow-covenant")!.passage)!;
    expect(verses.map((v) => v.verse)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    expect(verses.some((v) => /drank|drunk|naked/i.test(v.text))).toBe(false);
    expect(PARTIAL_CHAPTER_SCENES["rainbow-covenant"]).toBe("Genesis 9:1-17");
    expect(read("src/app/scene/[id]/page.tsx")).toContain("continueChapterCta");
  });

  it("appear in the hub, home list, timeline, and Continue order right after East of Eden", () => {
    const book = getBookIndex("genesis")!;
    const order = book.scenes.map((s) => s.id);
    expect(order.slice(6, 15)).toEqual(["east-of-eden", ...IDS]);
    expect([...V1_SCENE_IDS].slice(7, 15)).toEqual(IDS);
    expect(order[15]).toBe("tower-of-babel");
    expect(order).toContain("abram-called");
  });

  it("chains prev/next: East of Eden → Cain and Abel → … → The Table of Nations", () => {
    const chain = ["east-of-eden", ...IDS];
    for (let i = 1; i < chain.length; i += 1) {
      const nav = sceneNavigation(chain[i]);
      expect(nav.prev?.id, chain[i]).toBe(chain[i - 1]);
      if (i < chain.length - 1) expect(nav.next?.id, chain[i]).toBe(chain[i + 1]);
      expect(nav.hub?.slug).toBe("genesis");
    }
    expect(sceneNavigation("east-of-eden").next?.id).toBe("cain-and-abel");
    expect(sceneNavigation("table-of-nations").next?.id).toBe("tower-of-babel");
  });

  it("unlocks exactly its cards when each scene is completed, each with painted card art", () => {
    let completed: string[] = [...V1_SCENE_IDS].slice(0, 7);
    for (const id of IDS) {
      const cards = cardsForScene(id, "genesis");
      expect(cards.map((c) => c.id).sort(), id).toEqual([...EXPECTED_CARDS[id]].sort());
      expect(cards.every((c) => isCardUnlockable(c) && !c.comingSoon)).toBe(true);
      const newly = cards.filter((c) => c.type !== "promise");
      expect(newly.every((c) => cardState(c, completed) === "locked")).toBe(true);
      const result = completeScene(completed, id, "genesis");
      expect(result.newlyUnlocked.map((c) => c.id).sort()).toEqual(newly.map((c) => c.id).sort());
      completed = result.completedSceneIds;
      expect(cards.every((c) => cardState(c, completed) === "unlocked")).toBe(true);
      for (const card of cards) {
        const front = cardFrontVisual(card);
        expect(front.kind, card.id).toBe("photo");
        if (front.kind === "photo") expect(fs.existsSync(path.join(root, "public", front.src)), front.src).toBe(true);
        expect(card.passageRef).toMatch(/^Genesis ([4-9]|10):/);
        expect(card.art).toBeUndefined();
      }
    }
    const counts = collectionCounts(visibleCardsForBook("genesis"), completed);
    expect(counts).toMatchObject({ earned: 38, collectible: 93, comingSoon: 0, total: 93 });
  });

  it("computes dashboard totals from data: scenes N of 74, cards N of 93", () => {
    const listening = { scenesHeard: 0, minutes: 0, totalSeconds: 0 } as Parameters<typeof dashboardStats>[0]["listening"];
    const v1 = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 7), listening });
    expect([v1.scenesDone, v1.scenesTotal, v1.cardsEarned, v1.cardsTotal]).toEqual([7, V1_SCENE_IDS.length, 26, albumCardCounts([]).total]);
    const cain = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 8), listening });
    expect([cain.scenesDone, cain.cardsEarned]).toEqual([8, 30]);
    const throughTen = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 15), listening });
    expect([throughTen.scenesDone, throughTen.scenesTotal, throughTen.cardsEarned, throughTen.cardsTotal]).toEqual([15, V1_SCENE_IDS.length, 38, albumCardCounts([]).total]);
    const all = dashboardStats({ completedSceneIds: [...V1_SCENE_IDS], listening });
    expect([all.scenesDone, all.scenesTotal, all.cardsEarned, all.cardsTotal]).toEqual([V1_SCENE_IDS.length, V1_SCENE_IDS.length, 93, albumCardCounts([]).total]);
    expect(all.scenesTotal).toBe(V1_SCENE_IDS.length);
    expect(all.cardsTotal).toBe(albumCardCounts([]).total);
    // No UI hardcodes the old 7 / 21 totals.
    for (const rel of ["src/components/SceneProgressBar.tsx", "src/components/dashboard/HomeDashboard.tsx", "src/components/collection/CollectionClient.tsx"]) {
      expect(read(rel)).not.toMatch(/\bof 7\b|\/ 21\b|of 21\b/);
    }
  });

  it("has a reflection prompt and a draft discussion prompt for each scene", () => {
    const book = getBookIndex("genesis")!;
    for (const id of IDS) {
      expect(reflectionPromptFor(id)?.prompt.length, id).toBeGreaterThan(10);
      expect(book.discussions.some((d) => d.sceneId === id && d.draft)).toBe(true);
    }
  });

  it("wires narration audio for each scene and chapter, including the split Genesis 9 file", () => {
    for (const id of IDS) {
      const found = findAudioEntry(SCENES[id].passage);
      expect(found?.entry.id, id).toBe(id);
      expect(found && "file" in found.entry && found.entry.file, id).toBeTruthy();
    }
    const refs = [...audioEntries, ...chapterAudioEntries].map((e) => e.passage);
    expect(refs.some((r) => /^Genesis ([4-9]|10)\b/.test(r))).toBe(true);
    const files = fs.readdirSync(path.join(root, "public/audio"));
    expect(files.some((f) => /^genesis-([4-9]|10)-/.test(f))).toBe(true);
    expect(files).toEqual(expect.arrayContaining([
      "genesis-4-1-26.m4a",
      "genesis-9-1-17.m4a",
      "genesis-9-18-29.m4a",
      "genesis-9-1-29.m4a",
      "genesis-10-1-32.m4a",
    ]));
    expect(findChapterAudio("Genesis", 9)?.file).toBe("/audio/genesis-9-1-29.m4a");
  });

  it("marks narrator and speaker lines (the LORD, Cain, Eve, Lamech) exactly as the Genesis 3 pipeline would send them", () => {
    const scripts = narration.scenes;
    expect(scripts.map((s) => s.sceneId)).toEqual(IDS);
    for (const script of scripts) {
      const segs = script.segments as Parameters<typeof reconstructBsbText>[0];
      expect(script.passage).toBe(SCENES[script.sceneId as Gen410Id].passage);
      expect(reconstructBsbText(segs)).toBe(versesForPassageLabel(script.passage)!.map((v) => v.text).join(" "));
      const bySpeaker: Record<string, number> = {};
      for (const s of segs) bySpeaker[s.speaker] = (bySpeaker[s.speaker] ?? 0) + s.text.length;
      const { total, ...speakers } = script.characters as unknown as Record<string, number>;
      expect(speakers).toEqual(bySpeaker);
      expect(total).toBe(Object.values(bySpeaker).reduce((a, b) => a + b, 0));
      expect(total).toBeLessThanOrEqual(5000);
    }
    const cain = scripts.find((s) => s.sceneId === "cain-and-abel")!;
    expect(cain.speakers).toEqual(expect.arrayContaining(["narrator", "the_lord", "cain", "eve", "lamech_of_cain"]));
    const lordLine = cain.segments.find((s) => s.speaker === "the_lord" && s.verses === "9");
    expect(lordLine?.text).toBe("Where is your brother Abel?");
    expect(scripts.find((s) => s.sceneId === "building-the-ark")!.speakers).toEqual(["narrator", "the_lord"]);
    expect(scripts.find((s) => s.sceneId === "table-of-nations")!.speakers).toEqual(["narrator"]);
  });

  it("draws Genesis 5 as a family tree whose ages match the BSB text", () => {
    const ch5 = bsbGenesisChapter(5)!;
    const text = (ref: string) => {
      const m = ref.match(/5:(\d+)(?:-(\d+))?/)!;
      const a = Number(m[1]);
      const b = Number(m[2] ?? m[1]);
      return ch5.filter((v) => v.verse >= a && v.verse <= b).map((v) => v.text).join(" ");
    };
    expect(GENESIS_5_LINE.map((p) => p.name)).toEqual([
      "Adam", "Seth", "Enosh", "Kenan", "Mahalalel", "Jared", "Enoch", "Methuselah", "Lamech", "Noah",
    ]);
    for (const person of GENESIS_5_LINE) {
      const t = text(person.refs);
      expect(t, person.name).toContain(`${person.fatherAt} years old`);
      if (person.lifespan) expect(t, person.name).toMatch(new RegExp(`total of ${person.lifespan} years`));
    }
    expect(GENESIS_5_LINE.filter((p) => p.walkedWithGod).map((p) => p.name)).toEqual(["Enoch"]);
    expect(NOAH_SONS).toEqual(["Shem", "Ham", "Japheth"]);
    expect(read("src/components/scene/FamilyTree.tsx")).toContain('data-testid="family-tree"');
  });

  it("maps Genesis 10 into the regions of Japheth, Ham, and Shem", () => {
    expect(GENESIS_10_REGIONS.map((r) => r.son)).toEqual(["Japheth", "Ham", "Shem"]);
    const ch10 = bsbGenesisChapter(10)!.map((v) => v.text).join(" ");
    for (const region of GENESIS_10_REGIONS) {
      expect(region.peoples.length).toBeGreaterThanOrEqual(4);
      for (const p of region.peoples) {
        const first = p.name.split(/[ (]/)[0].replace(/'s$/, "");
        expect(ch10, p.name).toContain(first);
      }
    }
    expect(read("src/components/scene/NationsMap.tsx")).toContain('data-testid="nations-map"');
  });

  it("bundles official BSB and public-domain KJV/WEB/ASV text for Genesis 4–10 (no ESV)", () => {
    const bsb = JSON.parse(read("src/data/bsb-genesis-4-10.json"));
    expect(bsb._source).toBe("https://bereanbible.com/bsb.txt");
    expect(bsb._note).toMatch(/public domain/i);
    expect(bsb._note).toMatch(/NOT ESV/);
    for (let ch = 4; ch <= 10; ch += 1) {
      const count = BSB_GENESIS_CHAPTER_COUNTS[ch as keyof typeof BSB_GENESIS_CHAPTER_COUNTS];
      expect(bsbGenesisChapter(ch), `bsb ${ch}`).toHaveLength(count);
      for (const t of PD_TRANSLATION_IDS) {
        expect(pdChapter(t, ch), `${t} ${ch}`).toHaveLength(count);
        expect(versesForTranslation(t, `Genesis ${ch}:1-3`)).toHaveLength(3);
      }
    }
    expect(bsbGenesisChapter(4)![0].text).toMatch(/^And Adam had relations with his wife Eve/);
    expect(pdChapter("kjv", 9)![12].text).toMatch(/bow in the cloud/);
    for (const f of fs.readdirSync(path.join(root, "src/data/translations"))) expect(f).not.toMatch(/esv/i);
  });

  it("logs every new Genesis 4–10 image in docs/art-provenance.md", () => {
    const doc = read("docs/art-provenance.md");
    const files = [
      "cain-and-abel.jpg", "building-the-ark.jpg", "dove-and-altar.jpg", "rainbow-covenant.jpg",
      "adam-to-noah.jpg", "table-of-nations.svg", "the-flood.jpg",
      "char-cain.jpg", "char-abel.jpg", "moment-the-two-offerings.jpg", "moment-the-mark-of-cain.jpg",
      "moment-enoch-walked-with-god.jpg", "place-the-ark.jpg", "moment-two-by-two.jpg",
      "moment-the-dove-and-olive-leaf.jpg", "promise-rainbow.jpg", "place-the-nations.jpg",
    ];
    for (const f of files) expect(doc, f).toContain(f);
  });
});
