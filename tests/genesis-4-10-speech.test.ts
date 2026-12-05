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

const root = path.resolve(__dirname, "..");

const SCENES = [
  ["cain-and-abel", "Genesis 4:1-26", "/audio/genesis-4-1-26.m4a", "genesis-4"],
  ["adam-to-noah", "Genesis 5:1-32", "/audio/genesis-5-1-32.m4a", "genesis-5"],
  ["building-the-ark", "Genesis 6:1-22", "/audio/genesis-6-1-22.m4a", "genesis-6"],
  ["the-flood", "Genesis 7:1-24", "/audio/genesis-7-1-24.m4a", "genesis-7"],
  ["dove-and-altar", "Genesis 8:1-22", "/audio/genesis-8-1-22.m4a", "genesis-8"],
  ["rainbow-covenant", "Genesis 9:1-17", "/audio/genesis-9-1-17.m4a", null],
  ["noahs-drunkenness", "Genesis 9:18-29", "/audio/genesis-9-18-29.m4a", null],
  ["table-of-nations", "Genesis 10:1-32", "/audio/genesis-10-1-32.m4a", "genesis-10"],
] as const;

describe("Genesis 4–10 narration audio", () => {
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
    const ch9 = findChapterAudio("Genesis", 9);
    expect(ch9?.id).toBe("genesis-9");
    expect(ch9?.file).toBe("/audio/genesis-9-1-29.m4a");
    expect(fs.existsSync(path.join(root, "public/audio/genesis-9-1-29.m4a"))).toBe(true);
    expect(ch9!.measuredTimings?.frames).toHaveLength(ch9!.segments.length);
    const official9 = [...bsbGenesisChapter(9)!].map((v) => v.text).join(" ");
    expect(reconstructBsbText(ch9!.segments)).toBe(official9);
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
});
