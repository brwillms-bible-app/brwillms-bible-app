import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bsbGenesisChapter, versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import {
  findAudioEntry,
  findChapterAudio,
  reconstructBsbText,
  staticSpeechFile,
} from "@/lib/speech/audioMap";
import { handleSpeechRequest } from "@/lib/speech/speechRoute";
import { layoutVersesWithSegments } from "@/lib/speech/sync";
import { resolveVoice } from "@/lib/speech/voices";

const root = path.resolve(__dirname, "..");

const SCENES = [
  ["joseph-in-prison", "Genesis 40:1-23", "/audio/genesis-40-1-23.m4a", "genesis-40"],
  ["pharaohs-dreams", "Genesis 41:1-36", "/audio/genesis-41-1-36.m4a", null],
  ["joseph-over-egypt", "Genesis 41:37-57", "/audio/genesis-41-37-57.m4a", null],
  ["brothers-in-egypt", "Genesis 42:1-38", "/audio/genesis-42-1-38.m4a", "genesis-42"],
  ["benjamin-goes-down", "Genesis 43:1-34", "/audio/genesis-43-1-34.m4a", "genesis-43"],
  ["the-silver-cup", "Genesis 44:1-34", "/audio/genesis-44-1-34.m4a", "genesis-44"],
  ["joseph-reveals-himself", "Genesis 45:1-28", "/audio/genesis-45-1-28.m4a", "genesis-45"],
  ["jacob-goes-to-egypt", "Genesis 46:1-34", "/audio/genesis-46-1-34.m4a", "genesis-46"],
  ["jacob-before-pharaoh", "Genesis 47:1-31", "/audio/genesis-47-1-31.m4a", "genesis-47"],
  ["ephraim-and-manasseh", "Genesis 48:1-22", "/audio/genesis-48-1-22.m4a", "genesis-48"],
  ["jacobs-blessing", "Genesis 49:1-33", "/audio/genesis-49-1-33.m4a", "genesis-49"],
  ["joseph-buries-jacob", "Genesis 50:1-14", "/audio/genesis-50-1-14.m4a", null],
  ["meant-for-good", "Genesis 50:15-26", "/audio/genesis-50-15-26.m4a", null],
] as const;

describe("Genesis 40–50 narration audio", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("wires each scene to a saved AAC file with matching segment timings", () => {
    for (const [id, passage, file, chapterId] of SCENES) {
      const found = findAudioEntry(passage);
      expect(found?.entry.id, passage).toBe(id);
      expect(found && "file" in found.entry && found.entry.file, passage).toBe(file);
      expect(fs.existsSync(path.join(root, "public", file.slice(1))), file).toBe(true);
      const entry = found!.entry;
      if (entry.kind !== "tts-segments") throw new Error(id);
      expect(entry.measuredTimings?.frames).toHaveLength(entry.segments.length);
      expect(entry.measuredTimings?.sampleRate).toBe(44100);
      expect(staticSpeechFile(entry)).toBe(file);
      expect(reconstructBsbText(entry.segments)).toBe(
        versesForPassageLabel(passage)!.map((v) => v.text).join(" "),
      );
      if (chapterId) {
        const ch = Number(chapterId.split("-")[1]);
        expect(findChapterAudio("Genesis", ch)?.id).toBe(chapterId);
        expect(findChapterAudio("Genesis", ch)?.file).toBe(file);
      }
    }
    const ch41 = findChapterAudio("Genesis", 41);
    expect(ch41?.id).toBe("genesis-41");
    expect(ch41?.file).toBe("/audio/genesis-41-1-57.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-41-1-57.m4a"))).toBe(true);
    expect(ch41!.measuredTimings?.frames).toHaveLength(ch41!.segments.length);
    expect(reconstructBsbText(ch41!.segments)).toBe(
      [...bsbGenesisChapter(41)!].map((v) => v.text).join(" "),
    );
    const ch50 = findChapterAudio("Genesis", 50);
    expect(ch50?.id).toBe("genesis-50");
    expect(ch50?.file).toBe("/audio/genesis-50-1-26.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-50-1-26.m4a"))).toBe(true);
    expect(ch50!.measuredTimings?.frames).toHaveLength(ch50!.segments.length);
    expect(reconstructBsbText(ch50!.segments)).toBe(
      [...bsbGenesisChapter(50)!].map((v) => v.text).join(" "),
    );
  });

  it("keeps read-along layout in sync with segment timings for prison and meant-for-good", () => {
    for (const [id, passage] of [
      ["joseph-in-prison", "Genesis 40:1-23"],
      ["meant-for-good", "Genesis 50:15-26"],
    ] as const) {
      const found = findAudioEntry(passage);
      expect(found?.entry.id).toBe(id);
      const entry = found!.entry;
      if (entry.kind !== "tts-segments") throw new Error(id);
      const verses = versesForPassageLabel(passage)!.map((v) => ({ number: v.verse, text: v.text }));
      const layout = layoutVersesWithSegments(verses, entry.segments);
      expect(layout).toHaveLength(verses.length);
      expect(layout.every((row) => row.parts.length > 0), id).toBe(true);
      const frames = entry.measuredTimings!.frames;
      expect(frames.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
      expect(frames).toHaveLength(entry.segments.length);
    }
  });

  it("serves saved files from /api/speech without calling ElevenLabs", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    for (const [, passage, file] of SCENES) {
      const res = await handleSpeechRequest(new Request(`http://x/api/speech?ref=${encodeURIComponent(passage)}`));
      expect(res.status, passage).toBe(302);
      expect(res.headers.get("location"), passage).toBe(`http://x${file}`);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("resolves the Joseph-story cast on Will (six-voice cast), including Abram's Pharaoh", () => {
    expect(resolveVoice("young_joseph")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("governor_joseph")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("old_jacob")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("young_jacob")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("judah")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("genesis_pharaoh")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
    expect(resolveVoice("pharaoh")).toMatchObject({ voiceId: "bIHbv24MWmeRgasZH58o", source: "default" });
  });
});
