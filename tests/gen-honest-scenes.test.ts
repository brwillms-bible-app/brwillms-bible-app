import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getScene } from "@/lib/content";
import { getBookIndex, sceneNavigation } from "@/lib/books";
import { cardsForScene, isCardUnlockable, visibleCardsForBook } from "@/lib/cards";
import { versesForPassageLabel, bsbGenesisChapter, BSB_GENESIS_LAST_CHAPTER, BSB_GENESIS_CHAPTER_COUNTS } from "@/lib/scripture/bsbGenesis";
import { PD_TRANSLATION_IDS, pdChapter } from "@/lib/scripture/pdGenesis";
import { reconstructBsbText } from "@/lib/speech/audioMap";
import { V1_SCENE_IDS, V1_CARD_IDS, GENESIS_RANGE, SCOPE_LABEL } from "@/lib/v1Scope";
import narration410 from "@/data/narration-scripts/genesis-4-10.json";
import narration1125 from "@/data/narration-scripts/genesis-11-25.json";
import narration2636 from "@/data/narration-scripts/genesis-26-36.json";
import narration3739 from "@/data/narration-scripts/genesis-37-39.json";
import narration4050 from "@/data/narration-scripts/genesis-40-50.json";

const root = path.resolve(__dirname, "..");
const official = fs.readFileSync("/workspace/john-src/bsb.txt", "utf8");

function officialGenesis(): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of official.split(/\r?\n/)) {
    const match = line.match(/^Genesis (\d+):(\d+)\t(.*)$/);
    if (match) map.set(`${match[1]}:${match[2]}`, match[3].trim());
  }
  return map;
}

describe("honest-preview Genesis 1–50", () => {
  it("scopes v1 to Genesis 1–50 with 74 scenes and 93 cards", () => {
    expect(GENESIS_RANGE.chapters).toEqual([1, 50]);
    expect(SCOPE_LABEL).toBe("Genesis 1–50");
    expect(V1_SCENE_IDS).toHaveLength(74);
    expect(V1_CARD_IDS).toHaveLength(93);
    expect(visibleCardsForBook("genesis")).toHaveLength(93);
  });

  it("chains prev/next with no scene-level skips from Day One through Meant for Good", () => {
    const chain = [...V1_SCENE_IDS];
    expect(sceneNavigation(chain[0]).prev).toBeUndefined();
    for (let i = 0; i < chain.length; i += 1) {
      const nav = sceneNavigation(chain[i]);
      expect(nav.prev?.id, chain[i]).toBe(i === 0 ? undefined : chain[i - 1]);
      expect(nav.next?.id, chain[i]).toBe(i === chain.length - 1 ? undefined : chain[i + 1]);
    }
    expect(sceneNavigation("rainbow-covenant").next?.id).toBe("noahs-drunkenness");
    expect(sceneNavigation("visitors-at-the-tent").next?.id).toBe("the-mob-at-lots-door");
    expect(sceneNavigation("lot-in-the-cave").next?.id).toBe("abimelech-and-abraham");
    expect(sceneNavigation("the-promise-renewed").next?.id).toBe("isaac-and-rebekah-at-gerar");
    expect(sceneNavigation("rachel-at-the-well").next?.id).toBe("it-was-leah");
    expect(sceneNavigation("brothers-reconcile").next?.id).toBe("dinah-and-shechem");
    expect(sceneNavigation("rachel-and-benjamin").next?.id).toBe("reuben-and-bilhah");
    expect(sceneNavigation("esaus-line").next?.id).toBe("joseph-to-egypt");
    expect(sceneNavigation("joseph-to-egypt").next?.id).toBe("judah-and-tamar");
    expect(sceneNavigation("judah-and-tamar").next?.id).toBe("joseph-and-potiphars-wife");
    expect(sceneNavigation("joseph-and-potiphars-wife").next?.id).toBe("joseph-in-prison");
    expect(sceneNavigation("meant-for-good").next).toBeUndefined();
  });

  it("covers every official BSB verse in Genesis 1–50 across scene passages, word-for-word", () => {
    expect(BSB_GENESIS_LAST_CHAPTER).toBe(50);
    const officialMap = officialGenesis();
    const covered = new Set<string>();
    for (const id of V1_SCENE_IDS) {
      const scene = getScene(id)!;
      const verses = versesForPassageLabel(scene.passage);
      expect(verses, id).toBeDefined();
      const parsed = scene.passage.match(/^Genesis\s+(\d+):(\d+)(?:-(\d+):(\d+)|-(\d+))?$/)!;
      const c1 = Number(parsed[1]);
      const v1 = Number(parsed[2]);
      const c2 = parsed[3] ? Number(parsed[3]) : c1;
      const v2 = parsed[3] ? Number(parsed[4]) : parsed[5] ? Number(parsed[5]) : v1;
      // Walk official verses in the passage and compare.
      let idx = 0;
      for (let ch = c1; ch <= c2; ch += 1) {
        const first = ch === c1 ? v1 : 1;
        const last = ch === c2 ? v2 : BSB_GENESIS_CHAPTER_COUNTS[ch as keyof typeof BSB_GENESIS_CHAPTER_COUNTS];
        for (let n = first; n <= last; n += 1) {
          const key = `${ch}:${n}`;
          const officialText = officialMap.get(key);
          expect(officialText, `missing official ${key}`).toBeDefined();
          expect(verses![idx], `${id} ${key}`).toBeDefined();
          expect(verses![idx].text, `${id} ${key}`).toBe(officialText);
          expect(covered.has(key), `overlap ${key}`).toBe(false);
          covered.add(key);
          idx += 1;
        }
      }
      expect(idx).toBe(verses!.length);
    }
    const expected = [...officialMap.keys()].filter((key) => {
      const ch = Number(key.split(":")[0]);
      return ch >= 1 && ch <= 50;
    });
    expect(covered.size).toBe(expected.length);
    expect([...covered].sort()).toEqual(expected.sort());
  });

  it("stores every bundled BSB verse in Genesis 1–50 exactly as /workspace/john-src/bsb.txt", () => {
    const officialMap = officialGenesis();
    for (let ch = 1; ch <= 50; ch += 1) {
      const verses = bsbGenesisChapter(ch)!;
      expect(verses).toHaveLength(BSB_GENESIS_CHAPTER_COUNTS[ch as keyof typeof BSB_GENESIS_CHAPTER_COUNTS]);
      for (const verse of verses) {
        expect(verse.text, `Genesis ${ch}:${verse.verse}`).toBe(officialMap.get(`${ch}:${verse.verse}`));
      }
    }
    for (const tr of PD_TRANSLATION_IDS) {
      expect(pdChapter(tr, 37)?.length).toBe(36);
      expect(pdChapter(tr, 38)?.length).toBe(30);
      expect(pdChapter(tr, 39)?.length).toBe(23);
      expect(pdChapter(tr, 50)?.length).toBe(26);
      expect(pdChapter(tr, 41)?.length).toBe(57);
    }
  });

  it("keeps new and rebuilt narration scripts quote-stripped and at or under 5,000 characters", () => {
    const scripts = [
      ...narration410.scenes,
      ...narration1125.scenes,
      ...narration2636.scenes,
      ...narration3739.scenes,
      ...narration4050.scenes,
    ];
    const wanted = new Set([
      "noahs-drunkenness", "the-mob-at-lots-door", "lot-in-the-cave", "abimelech-and-abraham",
      "isaac-and-rebekah-at-gerar", "it-was-leah", "dinah-and-shechem", "reuben-and-bilhah",
      "joseph-to-egypt", "judah-and-tamar", "joseph-and-potiphars-wife",
      "joseph-in-prison", "pharaohs-dreams", "meant-for-good",
    ]);
    const found = scripts.filter((s) => wanted.has(s.sceneId));
    expect(found.map((s) => s.sceneId).sort()).toEqual([...wanted].sort());
    for (const script of found) {
      expect(script.characters.total).toBeLessThanOrEqual(5000);
      expect(script.characters.total).toBe(script.segments.reduce((n, seg) => n + seg.text.length, 0));
      expect(reconstructBsbText(script.segments)).toBe(
        versesForPassageLabel(script.passage)!.map((v) => v.text).join(" "),
      );
      for (const seg of script.segments) {
        if (seg.quoted) {
          expect(seg.text.startsWith("\u201c") || seg.text.startsWith('"')).toBe(false);
        }
      }
    }
    const audioDir = fs.readdirSync(path.join(root, "public/audio"));
    // Genesis 11–39 and 40–50 now have saved AAC (stitched helper recordings).
    expect(audioDir).toEqual(expect.arrayContaining([
      "genesis-19-1-38.m4a",
      "genesis-20-1-18.m4a",
      "genesis-34-1-31.m4a",
      "genesis-37-1-36.m4a",
      "genesis-38-1-30.m4a",
      "genesis-39-1-23.m4a",
      "genesis-40-1-23.m4a",
      "genesis-41-1-36.m4a",
      "genesis-41-37-57.m4a",
      "genesis-41-1-57.m4a",
      "genesis-50-1-14.m4a",
      "genesis-50-15-26.m4a",
      "genesis-50-1-26.m4a",
    ]));
  });

  it("unlocks painted cards on the new scenes, including Joseph's activated cards", () => {
    const expectCards: Record<string, string[]> = {
      "noahs-drunkenness": ["moment-the-cloak"],
      "the-mob-at-lots-door": ["moment-the-blinding"],
      "lot-in-the-cave": ["moment-lot-in-the-cave"],
      "abimelech-and-abraham": ["char-abimelech"],
      "it-was-leah": ["moment-it-was-leah"],
      "dinah-and-shechem": ["char-dinah", "moment-dinah"],
      "reuben-and-bilhah": ["char-reuben"],
      "joseph-to-egypt": ["char-joseph", "moment-joseph-to-egypt"],
      "judah-and-tamar": ["char-judah", "char-tamar", "moment-judahs-seal"],
      "joseph-and-potiphars-wife": ["moment-josephs-cloak"],
      "joseph-in-prison": ["moment-cupbearer-and-baker"],
      "pharaohs-dreams": ["char-pharaoh-joseph", "moment-pharaohs-dreams"],
      "joseph-over-egypt": ["char-asenath", "moment-joseph-vizier"],
      "benjamin-goes-down": ["char-benjamin"],
      "the-silver-cup": ["moment-judahs-plea"],
      "joseph-reveals-himself": ["moment-joseph-reveals"],
      "jacob-goes-to-egypt": ["journey-jacob-to-egypt"],
      "jacob-before-pharaoh": ["place-goshen"],
      "ephraim-and-manasseh": ["moment-ephraim-and-manasseh", "char-ephraim", "char-manasseh-genesis"],
      "jacobs-blessing": ["moment-jacobs-blessing"],
      "meant-for-good": ["promise-meant-for-good"],
    };
    for (const [id, ids] of Object.entries(expectCards)) {
      const cards = cardsForScene(id, "genesis").filter((c) => !c.comingSoon);
      expect(cards.map((c) => c.id).sort(), id).toEqual([...ids].sort());
      expect(cards.every((c) => isCardUnlockable(c))).toBe(true);
      const scene = getScene(id)!;
      expect(fs.existsSync(path.join(root, "public", scene.image ?? "")), scene.image).toBe(true);
    }
    const book = getBookIndex("genesis")!;
    expect(book.scenes.find((s) => s.id === "joseph-to-egypt")?.status).toBe("built");
    expect(book.scenes.find((s) => s.id === "joseph-and-potiphars-wife")?.status).toBe("built");
    expect(book.scenes.find((s) => s.id === "meant-for-good")?.status).toBe("built");
  });
});
