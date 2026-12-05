import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bsbGenesisChapter, versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import {
  audioEntries,
  findAudioEntry,
  findChapterAudio,
  reconstructBsbText,
  staticSpeechFile,
} from "@/lib/speech/audioMap";
import { handleSpeechRequest } from "@/lib/speech/speechRoute";
import { layoutVersesWithSegments } from "@/lib/speech/sync";
import gen1125 from "@/data/narration-scripts/genesis-11-25.json";
import gen2636 from "@/data/narration-scripts/genesis-26-36.json";
import gen3739 from "@/data/narration-scripts/genesis-37-39.json";

const root = path.resolve(__dirname, "..");
const SCRIPTS = [...gen1125.scenes, ...gen2636.scenes, ...gen3739.scenes];

function fileFor(passage: string): string {
  return `/audio/genesis-${passage.split(" ")[1].replace(/:/g, "-")}.m4a`;
}

describe("Genesis 11–39 narration audio", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("covers every Genesis 11–39 scene except the reused Genesis 12:1-9 recording", () => {
    expect(SCRIPTS).toHaveLength(45);
    const g12 = findAudioEntry("Genesis 12:1-9");
    expect(g12?.entry.id).toBe("genesis-12");
    expect(g12 && "file" in g12.entry && g12.entry.file).toBe("/audio/genesis-12-1-9.m4a");
  });

  it("saves each scene's clips with exactly its script lines and rebuilds BSB text", () => {
    for (const script of SCRIPTS) {
      const found = findAudioEntry(script.passage);
      expect(found?.entry.id, script.passage).toBe(script.sceneId);
      const entry = found!.entry;
      if (entry.kind !== "tts-segments") throw new Error(script.sceneId);
      // Every recorded clip corresponds 1:1 to a script line, in order, with identical text.
      expect(entry.segments, script.sceneId).toEqual(script.segments);
      expect(entry.measuredTimings?.sampleRate).toBe(44100);
      expect(entry.measuredTimings?.frames, script.sceneId).toHaveLength(script.segments.length);
      expect(entry.measuredTimings!.frames.every((f) => f > 0), script.sceneId).toBe(true);
      const file = fileFor(script.passage);
      expect(staticSpeechFile(entry), script.sceneId).toBe(file);
      expect(fs.existsSync(path.join(root, "public", file.slice(1))), file).toBe(true);
      expect(reconstructBsbText(entry.segments), script.sceneId).toBe(
        versesForPassageLabel(script.passage)!.map((v) => v.text).join(" "),
      );
    }
  });

  it("gives every chapter 11–39 a saved, timed full-chapter reading that rebuilds BSB exactly", () => {
    for (let ch = 11; ch <= 39; ch++) {
      const entry = findChapterAudio("Genesis", ch);
      expect(entry?.id, `Genesis ${ch}`).toBe(`genesis-${ch}`);
      expect(entry!.file, `Genesis ${ch}`).toMatch(new RegExp(`^/audio/genesis-${ch}-1-\\d+\\.m4a$`));
      expect(fs.existsSync(path.join(root, "public", entry!.file!.slice(1))), entry!.file).toBe(true);
      expect(entry!.measuredTimings?.frames, `Genesis ${ch}`).toHaveLength(entry!.segments.length);
      expect(reconstructBsbText(entry!.segments), `Genesis ${ch}`).toBe(
        [...bsbGenesisChapter(ch)!].map((v) => v.text).join(" "),
      );
    }
  });

  it("keeps whole-chapter scenes sharing their scene file", () => {
    for (const script of SCRIPTS) {
      const m = /^Genesis (\d+):1-(\d+)$/.exec(script.passage);
      if (!m) continue;
      const ch = Number(m[1]);
      if (bsbGenesisChapter(ch)!.length !== Number(m[2])) continue;
      expect(findChapterAudio("Genesis", ch)?.file, script.sceneId).toBe(fileFor(script.passage));
    }
  });

  it("keeps read-along layout in sync for Babel, the stolen blessing, and Potiphar's wife", () => {
    for (const passage of ["Genesis 11:1-9", "Genesis 27:1-40", "Genesis 39:1-23"]) {
      const entry = findAudioEntry(passage)!.entry;
      if (entry.kind !== "tts-segments") throw new Error(passage);
      const verses = versesForPassageLabel(passage)!.map((v) => ({ number: v.verse, text: v.text }));
      const layout = layoutVersesWithSegments(verses, entry.segments);
      expect(layout).toHaveLength(verses.length);
      expect(layout.every((row) => row.parts.length > 0), passage).toBe(true);
    }
  });

  it("serves saved files from /api/speech without calling ElevenLabs", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    for (const script of SCRIPTS) {
      const res = await handleSpeechRequest(
        new Request(`http://x/api/speech?ref=${encodeURIComponent(script.passage)}`),
      );
      expect(res.status, script.passage).toBe(302);
      expect(res.headers.get("location"), script.passage).toBe(`http://x${fileFor(script.passage)}`);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("never stores a secret in audio.json", () => {
    const raw = fs.readFileSync(path.join(root, "src/data/audio.json"), "utf8");
    expect(raw).not.toMatch(/xi-api-key|sk_[a-z0-9]{20,}/i);
    expect(audioEntries.length).toBeGreaterThan(60);
  });
});
