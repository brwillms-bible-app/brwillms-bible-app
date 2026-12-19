import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bsbGenesisChapter } from "@/lib/scripture/bsbGenesis";
import {
  findAudioEntry,
  findChapterAudio,
  reconstructBsbText,
  staticSpeechFile,
  chapterAudioEntries,
} from "@/lib/speech/audioMap";
import { chapterSpeechClip, findSceneAudio } from "@/lib/speech/chapterClip";
import { handleSpeechRequest } from "@/lib/speech/speechRoute";

import type { AudioEntry } from "@/lib/speech/audioMap";

/** Saved file of an audio entry, if the entry has one (tts-segments entries may carry an optional file). */
const fileOf = (entry: AudioEntry | undefined): string | undefined => (entry && "file" in entry ? entry.file : undefined);

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Genesis 1 chapter narration", () => {
  it("is a saved AAC chapter reading that does not attach to scene verse ranges", () => {
    const entry = findChapterAudio("Genesis", 1);
    expect(entry?.id).toBe("genesis-1");
    expect(entry?.passage).toBe("Genesis 1:1-31");
    expect(entry?.kind).toBe("tts-segments");
    expect(entry?.translation).toBe("bsb");
    expect(entry?.file).toBe("/audio/genesis-1-1-31.m4a");
    expect(staticSpeechFile(entry!)).toBe("/audio/genesis-1-1-31.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-1-1-31.m4a"))).toBe(true);
    expect(entry!.measuredTimings?.frames).toHaveLength(entry!.segments.length);
    expect(findChapterAudio("Genesis", 2)?.id).toBe("genesis-2");
    expect(findChapterAudio("Genesis", 3)?.id).toBe("genesis-3");
    // Scene ranges must keep using scene entries only — never this full chapter file.
    expect(findAudioEntry("Genesis 1:1-5")).toBeUndefined();
    expect(findAudioEntry("Genesis 1:26-31")).toBeUndefined();
    expect(findAudioEntry("Genesis 1")?.entry.id).toBe("genesis-1");
    expect(findAudioEntry("Genesis 1:1-31")?.entry.id).toBe("genesis-1");
    expect(chapterAudioEntries.some((e) => e.id === "genesis-1")).toBe(true);
  });

  it("reconstructs the official BSB Genesis 1 wording", () => {
    const entry = findChapterAudio("Genesis", 1)!;
    const official = bsbGenesisChapter(1)!.map((v) => v.text).join(" ");
    expect(reconstructBsbText(entry.segments)).toBe(official);
    expect(entry.segments.some((s) => s.speaker === "the_lord" && s.quoted)).toBe(true);
    expect(entry.segments[0]).toMatchObject({ speaker: "narrator", quoted: false });
  });

  it("the chapter page offers Listen and read-along for any chapter with saved audio", () => {
    // The chapter page delegates its body to ChapterScripture (read-along or translation-aware text).
    const page =
      fs.readFileSync(path.join(root, "src/app/book/[slug]/[chapter]/page.tsx"), "utf8") +
      fs.readFileSync(path.join(root, "src/components/ChapterScripture.tsx"), "utf8");
    const player = fs.readFileSync(path.join(root, "src/components/ChapterNarration.tsx"), "utf8");
    expect(page).toContain("findChapterAudio");
    expect(page).toContain("findChapterAudio(book.name, n)");
    expect(page).toContain("ChapterNarration");
    expect(player).toContain("Listen to ${book} ${chapter}");
    expect(player).toContain("SyncedSpeechPassage");
  });
});


describe("Genesis 1 scene narration uses a clip of the chapter recording", () => {
  const scenes = [
    { id: "creation-light", passage: "Genesis 1:1-5" },
    { id: "creation-sky-sea-land", passage: "Genesis 1:6-13" },
    { id: "creation-sun-stars-animals", passage: "Genesis 1:14-25" },
    { id: "creation-people", passage: "Genesis 1:26-31" },
  ] as const;

  it("leaves findAudioEntry unset for those scene ranges so /api/speech does not play the whole chapter", () => {
    expect(findAudioEntry("Genesis 1:1-5")).toBeUndefined();
    expect(findAudioEntry("Genesis 1:26-31")).toBeUndefined();
  });

  it("gives each Genesis 1 scene a clipped start/end of the saved chapter file", () => {
    let previousEnd = 0;
    for (const scene of scenes) {
      const found = findSceneAudio(scene.passage);
      expect(found?.entry.id, scene.id).toBe("genesis-1");
      expect(staticSpeechFile(found!.entry), scene.id).toBe("/audio/genesis-1-1-31.m4a");
      expect(found?.clip, scene.id).toBeTruthy();
      const clip = found!.clip!;
      expect(clip.startRatio).toBeGreaterThanOrEqual(previousEnd - 1e-9);
      expect(clip.endRatio).toBeGreaterThan(clip.startRatio);
      expect(clip.endRatio).toBeLessThanOrEqual(1);
      previousEnd = clip.endRatio;
    }
    const dayOne = findSceneAudio("Genesis 1:1-5")!.clip!;
    const dayTwo = findSceneAudio("Genesis 1:6-13")!.clip!;
    expect(dayOne.endRatio).toBeLessThanOrEqual(dayTwo.startRatio + 0.02);
  });

  it("trims the Day One script so layout matches official BSB Genesis 1:1-5", () => {
    const found = findSceneAudio("Genesis 1:1-5");
    const official = bsbGenesisChapter(1)!
      .filter((v) => v.verse >= 1 && v.verse <= 5)
      .map((v) => v.text)
      .join(" ");
    expect(reconstructBsbText(found!.clip!.segments)).toBe(official);
  });

  it("starts the clipped narration from Start the story in the same tap as the atmosphere", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    const player = src("src/components/ScenePlayer.tsx");
    expect(page).toContain("findSceneAudio");
    expect(page).toContain("speechClip=");
    expect(player).toContain("speechClip");
    expect(player).toContain("applyClipStart");
    expect(player).toContain("speechClip.endRatio");
    const start = player.slice(player.indexOf("const start = async"), player.indexOf("const beginScene = async"));
    expect(start.indexOf("playSpeech()")).toBeLessThan(start.indexOf("await beginScene()"));
    expect(start.indexOf("unlockAmbient()")).toBeLessThan(start.indexOf("playSpeech()"));
  });
});

describe("whole-chapter Listen shortcuts through /api/speech", () => {
  it("resolves every chapter that has a saved audio file, including Genesis 1", async () => {
    expect(chapterAudioEntries.length).toBeGreaterThan(0);
    for (const entry of chapterAudioEntries) {
      expect(entry.file && fs.existsSync(path.join(root, "public", entry.file.replace(/^\//, "")))).toBe(true);
      const found = findAudioEntry(entry.passage);
      expect(found, entry.passage).toBeTruthy();
      expect("file" in found!.entry && found!.entry.file).toBe(entry.file);
      const bare = entry.passage.replace(/:\d+-\d+$/, "");
      const fromBare = findAudioEntry(bare);
      expect(fromBare, bare).toBeTruthy();
      const file = "file" in fromBare!.entry ? fromBare!.entry.file : undefined;
      expect(file).toBe(entry.file);
      for (const ref of [entry.passage, bare]) {
        const res = await handleSpeechRequest(new Request(`http://x/api/speech?ref=${encodeURIComponent(ref)}`));
        expect(res.status, ref).toBe(302);
        expect(res.headers.get("location")).toMatch(new RegExp(`${entry.file!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
      }
    }
    // Genesis 2 keeps its scene entry for the exact garden range, but the file is the same.
    expect(fileOf(findAudioEntry("Genesis 2")?.entry)).toBe("/audio/genesis-2-1-25.m4a");
    expect(findAudioEntry("Genesis 3")?.entry.id).toBe("genesis-3");
    expect(findAudioEntry("Genesis 3:1-24")?.entry.id).toBe("genesis-3");
    expect(findAudioEntry("Genesis 3:1-22")?.entry.id).toBe("genesis-3-fall");
    // Genesis 9 keeps split scene clips; the chapter file is the concatenation.
    expect(findAudioEntry("Genesis 9:1-17")?.entry.id).toBe("rainbow-covenant");
    expect(findAudioEntry("Genesis 9:18-29")?.entry.id).toBe("noahs-drunkenness");
    expect(findAudioEntry("Genesis 9")?.entry.id).toBe("genesis-9");
    expect(findAudioEntry("Genesis 9:1-29")?.entry.id).toBe("genesis-9");
    expect(fileOf(findAudioEntry("Genesis 9")?.entry)).toBe("/audio/genesis-9-1-29.m4a");
    for (const n of [4, 5, 6, 7, 8, 10, 40, 42, 43, 44, 45, 46, 47, 48, 49]) {
      expect(findChapterAudio("Genesis", n), `chapter ${n}`).toBeTruthy();
      expect(fileOf(findAudioEntry(`Genesis ${n}`)?.entry), `Genesis ${n}`).toBe(
        findChapterAudio("Genesis", n)!.file,
      );
      const res = await handleSpeechRequest(new Request(`http://x/api/speech?ref=Genesis+${n}`));
      expect(res.status, `Genesis ${n} status`).toBe(302);
    }
    expect(findAudioEntry("Genesis 41:1-36")?.entry.id).toBe("pharaohs-dreams");
    expect(findAudioEntry("Genesis 41:37-57")?.entry.id).toBe("joseph-over-egypt");
    expect(findAudioEntry("Genesis 41")?.entry.id).toBe("genesis-41");
    expect(fileOf(findAudioEntry("Genesis 41")?.entry)).toBe("/audio/genesis-41-1-57.m4a");
    expect(findAudioEntry("Genesis 50:1-14")?.entry.id).toBe("joseph-buries-jacob");
    expect(findAudioEntry("Genesis 50:15-26")?.entry.id).toBe("meant-for-good");
    expect(findAudioEntry("Genesis 50")?.entry.id).toBe("genesis-50");
    expect(fileOf(findAudioEntry("Genesis 50")?.entry)).toBe("/audio/genesis-50-1-26.m4a");
  });
});
