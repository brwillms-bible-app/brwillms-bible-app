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
import { layoutVersesWithSegments } from "@/lib/speech/sync";
import { resolveVoice } from "@/lib/speech/voices";

const root = path.resolve(__dirname, "..");

function covers(label: string, verse: number): boolean {
  if (label.includes("-")) {
    const [a, b] = label.split("-").map(Number);
    return verse >= a && verse <= b;
  }
  return Number(label) === verse;
}

describe("Genesis 3 chapter narration", () => {
  it("is a saved AAC chapter reading that does not attach to scene verse ranges", () => {
    const entry = findChapterAudio("Genesis", 3);
    expect(entry?.id).toBe("genesis-3");
    expect(entry?.passage).toBe("Genesis 3:1-24");
    expect(entry?.kind).toBe("tts-segments");
    expect(entry?.translation).toBe("bsb");
    expect(entry?.file).toBe("/audio/genesis-3-1-24.m4a");
    expect(staticSpeechFile(entry!)).toBe("/audio/genesis-3-1-24.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-3-1-24.m4a"))).toBe(true);
    expect(entry!.measuredTimings?.frames).toHaveLength(entry!.segments.length);
    expect(entry!.measuredTimings?.sampleRate).toBe(44100);
    expect(findChapterAudio("Genesis", 2)?.id).toBe("genesis-2");
    // Scene ranges use their own trimmed clips, never the full chapter file.
    expect(findAudioEntry("Genesis 3:1-22")?.entry.id).toBe("genesis-3-fall");
    expect(findAudioEntry("Genesis 3:23-24")?.entry.id).toBe("genesis-3-east-of-eden");
    expect(findAudioEntry("Genesis 3:1-22")?.entry).not.toHaveProperty("file", "/audio/genesis-3-1-24.m4a");
    expect(chapterAudioEntries.some((e) => e.id === "genesis-3")).toBe(true);
  });

  it("reconstructs the official BSB Genesis 3 wording and tags each speaker", () => {
    const entry = findChapterAudio("Genesis", 3)!;
    const official = bsbGenesisChapter(3)!.map((v) => v.text).join(" ");
    expect(reconstructBsbText(entry.segments)).toBe(official);
    expect(entry.segments).toHaveLength(31);

    const speakers = entry.segments.map((s) => s.speaker);
    expect(speakers.filter((s) => s === "narrator")).toHaveLength(14);
    expect(speakers.filter((s) => s === "the_lord")).toHaveLength(8);
    expect(speakers.filter((s) => s === "satan")).toHaveLength(3);
    expect(speakers.filter((s) => s === "adam")).toHaveLength(3);
    expect(speakers.filter((s) => s === "eve")).toHaveLength(3);

    const forVerse = (n: number) => entry.segments.filter((s) => covers(s.verses, n));
    expect(forVerse(1).map((s) => s.speaker)).toEqual(["narrator", "satan"]);
    expect(forVerse(1).find((s) => s.speaker === "satan")?.quoted).toBe(true);
    expect(forVerse(1).find((s) => s.speaker === "satan")?.text).toMatch(/Did God really say/);
    expect(forVerse(2).map((s) => s.speaker)).toEqual(["narrator", "eve"]);
    expect(forVerse(3).map((s) => s.speaker)).toEqual(["eve"]);
    expect(forVerse(4).map((s) => s.speaker)).toEqual(["satan", "narrator"]);
    expect(forVerse(4).find((s) => s.speaker === "narrator")?.text).toBe("the serpent told the woman.");
    expect(forVerse(5).map((s) => s.speaker)).toEqual(["satan"]);
    expect(forVerse(10).map((s) => s.speaker)).toEqual(["adam", "narrator", "adam"]);
    expect(forVerse(12).map((s) => s.speaker)).toEqual(["narrator", "adam"]);
    expect(forVerse(13).map((s) => s.speaker)).toEqual(["narrator", "the_lord", "eve", "narrator", "eve"]);
    expect(entry.segments.some((s) => s.speaker === "the_lord" && s.verses === "14-15" && s.quoted)).toBe(true);
    expect(entry.segments.some((s) => s.speaker === "the_lord" && s.verses === "17-19" && s.quoted)).toBe(true);

    const verses = bsbGenesisChapter(3)!.map((v) => ({ number: v.verse, text: v.text }));
    const layout = layoutVersesWithSegments(verses, entry.segments);
    expect(layout).toHaveLength(24);
    expect(layout[0].parts.some((p) => p.speaker === "satan")).toBe(true);
    expect(layout[3].parts.some((p) => p.speaker === "satan")).toBe(true);
  });

  it("uses Bill, Callum, Eric, and Bella for the LORD, Satan, Adam, and Eve", () => {
    expect(resolveVoice("the_lord")).toMatchObject({ voiceId: "pqHfZKP75CvOlQylNhV4", source: "default" });
    expect(resolveVoice("satan")).toMatchObject({ voiceId: "N2lVS1w4EtoT3dr4eOWO", source: "default" });
    expect(resolveVoice("adam")).toMatchObject({ voiceId: "cjVigY5qzO86Huf0OWal", source: "default" });
    expect(resolveVoice("eve")).toMatchObject({ voiceId: "hpp4J3VqNfWAUOO0d1Us", source: "default" });
  });
});
