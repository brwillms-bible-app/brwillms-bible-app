import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getScene } from "@/lib/content";
import { getRawBookIndex, sceneNavigation } from "@/lib/books";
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
import { versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { findAudioEntry, findChapterAudio, reconstructBsbText, staticSpeechFile } from "@/lib/speech/audioMap";
import { V1_SCENE_IDS } from "@/lib/v1Scope";

const root = path.resolve(__dirname, "..");
const NEW_SCENES = ["garden-of-eden", "the-fall", "east-of-eden"] as const;

const EXPECTED_CARDS: Record<(typeof NEW_SCENES)[number], string[]> = {
  "garden-of-eden": [
    "moment-seventh-day-rest",
    "place-garden-of-eden",
    "moment-two-trees",
    "moment-adam-names-the-animals",
  ],
  "the-fall": [
    "char-satan",
    "moment-the-serpent-speaks",
    "moment-the-fruit-is-taken",
    "promise-the-first-promise",
    "moment-garments-of-skin",
  ],
  "east-of-eden": ["moment-east-of-eden"],
};

describe("Emmaus v1: Garden of Eden, The Fall, East of Eden scenes", () => {
  it("are built playable scenes with painted art, BSB references, and the eden palette", () => {
    const raw = getRawBookIndex("genesis")!;
    const refs = { "garden-of-eden": "Genesis 2:1-25", "the-fall": "Genesis 3:1-22", "east-of-eden": "Genesis 3:23-24" };
    for (const id of NEW_SCENES) {
      const scene = getScene(id);
      expect(scene, id).toBeDefined();
      expect(scene!.passage).toBe(refs[id]);
      expect(scene!.palette).toBe("eden");
      expect(scene!.mapId).toBe("primeval-near-east");
      expect(fs.existsSync(path.join(root, "public", scene!.image ?? ""))).toBe(true);
      const entry = raw.scenes.find((s) => s.id === id)!;
      expect(entry.status).toBe("built");
      expect(entry.thumbnail).toBe(scene!.image);
      expect(entry.timelineId).toBe("primeval");
      // Text comes from the bundled public-domain BSB, never stored ESV.
      expect(versesForPassageLabel(scene!.passage)?.length).toBeGreaterThan(0);
    }
    expect(versesForPassageLabel("Genesis 2:1-25")).toHaveLength(25);
    expect(versesForPassageLabel("Genesis 3:1-22")).toHaveLength(22);
    expect(versesForPassageLabel("Genesis 3:23-24")).toHaveLength(2);
  });

  it("chains Continue / next-scene navigation through all seven v1 scenes", () => {
    const ids = [...V1_SCENE_IDS].slice(0, 7);
    for (let i = 0; i < ids.length; i += 1) {
      const nav = sceneNavigation(ids[i]);
      expect(nav.prev?.id).toBe(ids[i - 1]);
      expect(nav.next?.id).toBe(ids[i + 1] ?? "cain-and-abel");
    }
  });

  it("unlocks exactly its garden/fall cards when each scene is completed", () => {
    let completed: string[] = ["creation-light", "creation-sky-sea-land", "creation-sun-stars-animals", "creation-people"];
    for (const id of NEW_SCENES) {
      const cards = cardsForScene(id, "genesis");
      expect(cards.map((c) => c.id).sort()).toEqual([...EXPECTED_CARDS[id]].sort());
      expect(cards.every((c) => isCardUnlockable(c))).toBe(true);
      const earnedHere = cards.filter((c) => !completed.includes(
        // Promise cards may already be earned from the book's first scene.
        c.type === "promise" ? "creation-light" : (c.sceneId ?? id),
      ));
      // "the-fall" still lists the first-promise card, but that card is already earned on Day One.
      expect(earnedHere.every((c) => cardState(c, completed) === "locked")).toBe(true);
      const result = completeScene(completed, id, "genesis");
      expect(result.newlyUnlocked.map((c) => c.id).sort()).toEqual(earnedHere.map((c) => c.id).sort());
      completed = result.completedSceneIds;
      expect(cards.every((c) => cardState(c, completed) === "unlocked")).toBe(true);
      // Every new card shows its painted film-still vignette.
      for (const card of cards) expect(cardFrontVisual(card).kind, card.id).toBe("photo");
    }
    const all = visibleCardsForBook("genesis");
    const counts = collectionCounts(all, completed);
    // Genesis 1–3 earns 27 of the in-scope cards (all eight Genesis promises unlock on Day One).
    expect(counts.earned).toBe(27);
    expect(counts.comingSoon).toBe(0);
  });

  it("updates dashboard scenes N of M and cards N of M (totals now include Genesis 4–10)", () => {
    const listening = { scenesHeard: 0, minutes: 0, totalSeconds: 0 } as Parameters<typeof dashboardStats>[0]["listening"];
    const four = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 4), listening });
    expect([four.scenesDone, four.scenesTotal, four.cardsTotal]).toEqual([4, V1_SCENE_IDS.length, albumCardCounts([]).total]);
    expect(four.cardsEarned).toBe(18);
    const garden = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 5), listening });
    expect([garden.scenesDone, garden.cardsEarned]).toEqual([5, 22]);
    const v1 = dashboardStats({ completedSceneIds: V1_SCENE_IDS.slice(0, 7), listening });
    expect([v1.scenesDone, v1.cardsEarned]).toEqual([7, 27]);
  });

  it("has a reflection prompt for each new scene", () => {
    for (const id of NEW_SCENES) expect(reflectionPromptFor(id)?.prompt.length, id).toBeGreaterThan(10);
  });

  it("wires The Fall and East of Eden to clips of the approved Genesis 3 reading", () => {
    const fall = findAudioEntry("Genesis 3:1-22");
    const east = findAudioEntry("Genesis 3:23-24");
    expect(fall?.entry.id).toBe("genesis-3-fall");
    expect(east?.entry.id).toBe("genesis-3-east-of-eden");
    expect(staticSpeechFile(fall!.entry)).toBe("/audio/genesis-3-1-22.m4a");
    expect(staticSpeechFile(east!.entry)).toBe("/audio/genesis-3-23-24.m4a");
    for (const f of ["genesis-3-1-22.m4a", "genesis-3-23-24.m4a"]) {
      expect(fs.existsSync(path.join(root, "public/audio", f))).toBe(true);
    }
    // The clips reuse the chapter's segments (Bill, Callum, Eric, Bella, Roger) without change.
    const chapter = findChapterAudio("Genesis", 3)!;
    if (fall!.entry.kind !== "tts-segments" || east!.entry.kind !== "tts-segments") throw new Error("expected segments");
    expect([...fall!.entry.segments, ...east!.entry.segments]).toEqual(chapter.segments);
    // The clips reuse the chapter's segments. Each segment's frame count includes the pause that follows it,
    // so the Fall's last segment is one inter-line pause (~0.25 s) longer inside the chapter, where East of Eden
    // follows it, than at the end of the standalone Fall clip. Every other boundary must match exactly.
    const sceneFrames = [...fall!.entry.measuredTimings!.frames, ...east!.entry.measuredTimings!.frames];
    const chapterFrames = chapter.measuredTimings!.frames;
    const boundary = fall!.entry.measuredTimings!.frames.length - 1;
    expect(sceneFrames.filter((_, i) => i !== boundary)).toEqual(chapterFrames.filter((_, i) => i !== boundary));
    const gapFrames = chapterFrames[boundary] - sceneFrames[boundary];
    expect(gapFrames).toBeGreaterThanOrEqual(0);
    expect(gapFrames).toBeLessThanOrEqual(Math.ceil((0.25 * 44100) / 1152) + 1);
    expect(reconstructBsbText(east!.entry.segments)).toBe(
      versesForPassageLabel("Genesis 3:23-24")!.map((v) => v.text).join(" "),
    );
    expect(fall!.entry.segments.some((s) => s.speaker === "the_lord")).toBe(true);
    expect(fall!.entry.segments.some((s) => s.speaker === "satan")).toBe(true);
    // Genesis 2 has its own approved narration (see genesis-2-speech.test.ts).
    expect(findAudioEntry("Genesis 2:1-25")?.entry.id).toBe("genesis-2-garden");
  });
});
