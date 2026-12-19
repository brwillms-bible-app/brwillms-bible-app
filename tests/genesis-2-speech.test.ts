import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bsbGenesisChapter } from "@/lib/scripture/bsbGenesis";
import { findAudioEntry, findChapterAudio, reconstructBsbText, staticSpeechFile } from "@/lib/speech/audioMap";
import { layoutVersesWithSegments } from "@/lib/speech/sync";
import { resolveVoice } from "@/lib/speech/voices";

const root = path.resolve(__dirname, "..");

describe("Genesis 2 narration (Garden of Eden)", () => {
  it("is a saved AAC reading used by the Garden of Eden scene and the chapter page", () => {
    const scene = findAudioEntry("Genesis 2:1-25");
    expect(scene?.entry.id).toBe("genesis-2-garden");
    expect(staticSpeechFile(scene!.entry)).toBe("/audio/genesis-2-1-25.m4a");
    const chapter = findChapterAudio("Genesis", 2);
    expect(chapter?.id).toBe("genesis-2");
    expect(chapter?.file).toBe("/audio/genesis-2-1-25.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-2-1-25.m4a"))).toBe(true);
    expect(chapter!.measuredTimings?.frames).toHaveLength(chapter!.segments.length);
    expect(chapter!.measuredTimings?.sampleRate).toBe(44100);
    if (scene!.entry.kind !== "tts-segments") throw new Error("expected segments");
    expect(scene!.entry.segments).toEqual(chapter!.segments);
    expect(scene!.entry.measuredTimings?.frames).toEqual(chapter!.measuredTimings?.frames);
  });

  it("reconstructs the official BSB Genesis 2 wording with the approved cast", () => {
    const entry = findChapterAudio("Genesis", 2)!;
    const verses = bsbGenesisChapter(2)!;
    expect(reconstructBsbText(entry.segments)).toBe(verses.map((v) => v.text).join(" "));
    expect(entry.segments).toHaveLength(14);
    const lord = entry.segments.filter((s) => s.speaker === "the_lord");
    expect(lord.map((s) => s.verses)).toEqual(["16-17", "18"]);
    expect(lord.every((s) => s.quoted)).toBe(true);
    const adam = entry.segments.filter((s) => s.speaker === "adam");
    expect(adam.map((s) => s.verses)).toEqual(["23"]);
    expect(adam[0].text).toMatch(/^This is now bone of my bones/);
    expect(new Set(entry.segments.map((s) => s.speaker))).toEqual(new Set(["narrator", "the_lord", "adam"]));
    // Default voices: Roger narrator, Bill the LORD, Will Adam (six-voice cast).
    expect(resolveVoice("narrator")).toMatchObject({ voiceId: "CwhRBWXzGAHq8TQ4Fs17" });
    expect(resolveVoice("the_lord")).toMatchObject({ voiceId: "pqHfZKP75CvOlQylNhV4" });
    expect(resolveVoice("adam")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o" });
    const layout = layoutVersesWithSegments(
      verses.map((v) => ({ number: v.verse, text: v.text })),
      entry.segments,
    );
    expect(layout).toHaveLength(25);
    expect(layout[15].parts.map((p) => p.speaker)).toEqual(["narrator", "the_lord"]);
    expect(layout[22].parts.map((p) => p.speaker)).toEqual(["narrator", "adam"]);
  });
});
