import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import genesis12 from "@/data/bsb-stub/genesis-12.json";
import { audioEntries } from "@/lib/speech/audioMap";
import { handleSpeechManifestRequest } from "@/lib/speech/speechManifest";
import {
  MPEG1_LAYER3_SAMPLES_PER_FRAME,
  activeSegmentIndex,
  countMpeg1Layer3Frames,
  estimateTimingsByCharacters,
  isRedLetterSpeaker,
  layoutVersesWithSegments,
  scaleTimings,
  timingsFromFrameCounts,
  timingsFromMpegParts,
  verseTimingsFromLayout,
  activeVerseNumber,
} from "@/lib/speech/sync";

const GENESIS_FRAMES = [72, 971, 1135, 95, 708]; // re-measured after the Dec 19, 2026 clean single-encode rebuild of genesis-12-1-9.m4a
const SAMPLE_RATE = 44100;

function genesisEntry() {
  const entry = audioEntries.find((e) => e.id === "genesis-12");
  if (!entry || entry.kind !== "tts-segments") throw new Error("genesis-12 missing");
  return entry;
}

function frameSeconds(frames: number, sampleRate = SAMPLE_RATE) {
  return (frames * MPEG1_LAYER3_SAMPLES_PER_FRAME) / sampleRate;
}

describe("measured MPEG timings", () => {
  it("turns Genesis 12 frame counts into start/duration at 44.1 kHz", () => {
    const timings = timingsFromFrameCounts(GENESIS_FRAMES, SAMPLE_RATE);
    expect(timings).toHaveLength(5);
    expect(timings[0]).toEqual({ start: 0, duration: frameSeconds(GENESIS_FRAMES[0]) });
    expect(timings[1].start).toBeCloseTo(frameSeconds(GENESIS_FRAMES[0]), 5);
    expect(timings[1].duration).toBeCloseTo(frameSeconds(GENESIS_FRAMES[1]), 5);
    expect(timings[2].start).toBeCloseTo(frameSeconds(GENESIS_FRAMES[0] + GENESIS_FRAMES[1]), 5);
    expect(timings[2].duration).toBeCloseTo(frameSeconds(GENESIS_FRAMES[2]), 5);
    expect(timings[3].start).toBeCloseTo(frameSeconds(GENESIS_FRAMES[0] + GENESIS_FRAMES[1] + GENESIS_FRAMES[2]), 5);
    expect(timings[3].duration).toBeCloseTo(frameSeconds(GENESIS_FRAMES[3]), 5);
    expect(timings[4].start).toBeCloseTo(
      frameSeconds(GENESIS_FRAMES[0] + GENESIS_FRAMES[1] + GENESIS_FRAMES[2] + GENESIS_FRAMES[3]),
      5,
    );
    expect(timings[4].duration).toBeCloseTo(frameSeconds(GENESIS_FRAMES[4]), 5);
    const total = timings.reduce((n, t) => n + t.duration, 0);
    expect(total).toBeCloseTo(frameSeconds(GENESIS_FRAMES.reduce((a, b) => a + b)), 10);
    expect(genesisEntry().measuredTimings).toMatchObject({ sampleRate: SAMPLE_RATE, frames: GENESIS_FRAMES });
  });

  it("scales timings to the audio element's actual duration", () => {
    const timings = timingsFromFrameCounts(GENESIS_FRAMES);
    const total = timings.reduce((n, t) => n + t.duration, 0);
    const scaled = scaleTimings(timings, total * 2);
    expect(scaled[0].start).toBe(0);
    expect(scaled[4].start + scaled[4].duration).toBeCloseTo(total * 2, 8);
    expect(scaled[1].duration).toBeCloseTo(timings[1].duration * 2, 8);
    expect(scaleTimings(timings, 0)).toEqual(timings);
  });

  it("falls back to character-count proportions when no measured timings exist", () => {
    const timings = estimateTimingsByCharacters(["ab", "abcd", ""], 7);
    expect(timings.map((t) => t.duration)).toEqual([2, 4, 1]);
    expect(timings.map((t) => t.start)).toEqual([0, 2, 6]);
  });

  it("picks the active segment, including exact boundaries", () => {
    const timings = [
      { start: 0, duration: 2 },
      { start: 2, duration: 3 },
      { start: 5, duration: 1 },
    ];
    expect(activeSegmentIndex(timings, 0)).toBe(0);
    expect(activeSegmentIndex(timings, 1.999)).toBe(0);
    expect(activeSegmentIndex(timings, 2)).toBe(1);
    expect(activeSegmentIndex(timings, 4.9)).toBe(1);
    expect(activeSegmentIndex(timings, 5)).toBe(2);
    expect(activeSegmentIndex(timings, 99)).toBe(2);
    expect(activeSegmentIndex([], 1)).toBe(-1);
  });
});

describe("MPEG-1 Layer III frame counting", () => {
  // 128 kb/s, 44.1 kHz, no padding: floor(144 * 128000 / 44100) = 417
  const FRAME_LEN = 417;

  function mpegFrame(count = 1, prefix = new Uint8Array(0)): Uint8Array {
    const header = [0xff, 0xfb, 0x90, 0x00];
    const frame = new Uint8Array(FRAME_LEN);
    frame.set(header);
    const out = new Uint8Array(prefix.length + FRAME_LEN * count);
    out.set(prefix);
    for (let i = 0; i < count; i++) out.set(frame, prefix.length + i * FRAME_LEN);
    return out;
  }

  it("skips an ID3v2 tag and counts frames, including a tag between concatenated clips", () => {
    const id3 = new Uint8Array(10 + 20);
    id3.set([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 20]);
    const first = mpegFrame(3, id3);
    const second = mpegFrame(2, id3);
    const joined = new Uint8Array(first.length + second.length);
    joined.set(first);
    joined.set(second, first.length);

    expect(countMpeg1Layer3Frames(first)).toEqual({ frames: 3, sampleRate: 44100 });
    expect(countMpeg1Layer3Frames(joined)).toEqual({ frames: 5, sampleRate: 44100 });
    const timings = timingsFromMpegParts([first, second]);
    expect(timings).toHaveLength(2);
    expect(timings[0].duration).toBeCloseTo(frameSeconds(3), 10);
    expect(timings[1].start).toBeCloseTo(frameSeconds(3), 10);
    expect(timings[1].duration).toBeCloseTo(frameSeconds(2), 10);
  });

  it("keeps baked Genesis 12 frame proportions for the saved AAC, which the client scales to actual duration", () => {
    const file = path.join(path.resolve(__dirname, ".."), "public/audio/genesis-12-1-9.m4a");
    expect(fs.existsSync(file)).toBe(true);
    const timings = timingsFromFrameCounts(GENESIS_FRAMES, SAMPLE_RATE);
    const total = timings.reduce((n, t) => n + t.duration, 0);
    // Frame-count duration is ~77.714s; the 64 kb/s AAC is ~77.694s. The client scales to actual duration.
    expect(total).toBeCloseTo(frameSeconds(GENESIS_FRAMES.reduce((a, b) => a + b)), 10);
    expect(fs.existsSync(path.join(path.resolve(__dirname, ".."), "public/audio/genesis-12-1-9.mp3"))).toBe(false);
  });
});

describe("verse layout and red-letter speakers", () => {
  it("splits Genesis 12 verses onto narrator and the_lord segments, preserving quotes", () => {
    const entry = genesisEntry();
    const layout = layoutVersesWithSegments(genesis12.verses, entry.segments);
    expect(layout.map((v) => v.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(layout[0].parts.map((p) => p.speaker)).toEqual(["narrator", "the_lord"]);
    expect(layout[0].parts[0].text).toBe("Then the LORD said to Abram, ");
    expect(layout[0].parts[1].text.startsWith("\u201cLeave")).toBe(true);
    expect(layout[1].parts).toEqual([
      expect.objectContaining({ speaker: "the_lord", segmentIndex: 1 }),
    ]);
    expect(layout[2].parts.at(-1)?.text.endsWith("\u201d")).toBe(true);
    expect(layout[3].parts).toEqual([expect.objectContaining({ speaker: "narrator", segmentIndex: 2 })]);
    expect(layout[6].parts.map((p) => p.speaker)).toEqual(["narrator", "the_lord", "narrator"]);
    expect(layout[6].parts[1].text).toBe("\u201cI will give this land to your offspring.\u201d ");
    expect(layout[6].parts[2].text.startsWith("So Abram built")).toBe(true);
    expect(layout[8].parts).toEqual([expect.objectContaining({ speaker: "narrator", segmentIndex: 4 })]);
  });

  it("falls back to one narrator part per verse when the text does not match the segments", () => {
    const layout = layoutVersesWithSegments(
      [{ number: 1, text: "Not the BSB." }],
      [{ speaker: "the_lord", verses: "1", quoted: true, text: "Leave" }],
    );
    expect(layout).toEqual([
      { number: 1, parts: [{ segmentIndex: -1, speaker: "narrator", quoted: false, text: "Not the BSB." }] },
    ]);
  });

  it("enables red-letter styling only for speakers listed for the scene", () => {
    expect(isRedLetterSpeaker("the_lord", ["the_lord"])).toBe(true);
    expect(isRedLetterSpeaker("narrator", ["the_lord"])).toBe(false);
    expect(isRedLetterSpeaker("the_lord", undefined)).toBe(false);
    expect(isRedLetterSpeaker("the_lord", [])).toBe(false);
  });

  it("styles Genesis 12 LORD lines from static audio.json segments with no timings or manifest fetch", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() => {
      throw new Error("layout must not fetch or call ElevenLabs");
    });
    const entry = genesisEntry();
    const layout = layoutVersesWithSegments(genesis12.verses, entry.segments);
    const lordParts = layout.flatMap((v) => v.parts).filter((p) => isRedLetterSpeaker(p.speaker, ["the_lord"]));
    expect(lordParts.length).toBeGreaterThanOrEqual(2);
    expect(entry.measuredTimings).toBeDefined();
    // Timings exist in the map but are not required to assign speakers.
    expect(lordParts.every((p) => p.segmentIndex === 1 || p.segmentIndex === 3)).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("GET /api/speech/manifest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const req = (ref: string, extra: Record<string, string> = {}) => {
    const u = new URL("http://x/api/speech/manifest");
    if (ref) u.searchParams.set("ref", ref);
    for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
    return new Request(u);
  };

  it("returns Genesis 12 segments and measured timings without calling ElevenLabs", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() => {
      throw new Error("manifest must not call fetch / ElevenLabs");
    });
    const res = await handleSpeechManifestRequest(req("Genesis 12:1-9"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.timingSource).toBe("measured");
    expect(body.passage).toBe("Genesis 12:1-9");
    expect(body.segments).toHaveLength(5);
    expect(body.segments.map((s: { speaker: string }) => s.speaker)).toEqual([
      "narrator",
      "the_lord",
      "narrator",
      "the_lord",
      "narrator",
    ]);
    expect(body.timings).toHaveLength(5);
    expect(body.timings[3].start).toBeCloseTo(
      frameSeconds(GENESIS_FRAMES[0] + GENESIS_FRAMES[1] + GENESIS_FRAMES[2]),
      5,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(JSON.stringify(body).includes("ELEVENLABS")).toBe(false);
  });

  it("refuses ESV and unknown mappings; John 21 now returns measured segments", async () => {
    const esv = await handleSpeechManifestRequest(req("Genesis 12:1-9", { translation: "esv" }));
    expect(esv.status).toBe(400);
    const missing = await handleSpeechManifestRequest(req("Psalm 23"));
    expect(missing.status).toBe(404);
    // The old file-only John 21 voice test is gone; the full-chapter recording has segment timings.
    const john = await handleSpeechManifestRequest(req("John 21"));
    expect(john.status).toBe(200);
    expect((await john.json()).timingSource).toBe("measured");
  });
});


describe("Start Story red-letter wiring", () => {
  const root = path.resolve(__dirname, "..");

  it("passes static tts-segments into ScenePlayer so LORD lines are styled before Start the story", () => {
    const page = fs.readFileSync(path.join(root, "src/app/scene/[id]/page.tsx"), "utf8");
    const player = fs.readFileSync(path.join(root, "src/components/ScenePlayer.tsx"), "utf8");
    expect(page).toMatch(/speechSegments=\{speechSegments\}/);
    expect(page).toMatch(/entry\.kind === "tts-segments"/);
    expect(player).toMatch(/speechManifest\?\.segments \?\? speechSegments/);
    expect(player).toMatch(/<DivineSpeechLegend/);
    const legend = fs.readFileSync(path.join(root, "src/components/scripture/JesusMark.tsx"), "utf8");
    expect(legend).toMatch(/data-testid="red-letter-legend"/);
    expect(legend).toMatch(/The LORD/);
    // Highlight still follows audio only: activeVerse starts at -1 and start() does not load the manifest.
    expect(player).toMatch(/useState\(-1\)/);
    const start = player.slice(player.indexOf("const start = async"), player.indexOf("const data ="));
    expect(start).toContain("/api/passage");
    expect(start).not.toContain("/api/speech");
    expect(start).not.toContain("setSpeechManifest");
    expect(start).not.toContain("ElevenLabs");
  });

  it("styles the legend and LORD lines in bold #1d4ed8, with AA muted footnote color", () => {
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toMatch(/--lord:\s*#1d4ed8/);
    // The Night THEME (not the Night Sky palette) brightens the LORD blue for the dark page.
    expect(css).toMatch(/data-theme="night"\] \{[\s\S]*?--lord:\s*#9db8ff/);
    expect(css).toMatch(/\.speech-red-letter \{ color: var\(--lord\); font-weight: 700; \}/);
    expect(css).toMatch(/\.speech-red-letter-note \{[^}]*color: var\(--muted\)/);
    expect(css).toMatch(/--highlight:\s*#f3c56e/);
    expect(css).toMatch(/\.speech-seg-active \{[\s\S]*?background: var\(--highlight\)/);

  });
});

describe("Genesis 12 whole-verse highlight", () => {
  it("advances the active unit one verse at a time from 1 through 9", () => {
    const entry = genesisEntry();
    const layout = layoutVersesWithSegments(genesis12.verses, entry.segments);
    const segmentTimings = timingsFromFrameCounts(GENESIS_FRAMES, SAMPLE_RATE);
    const verses = verseTimingsFromLayout(layout, segmentTimings);
    expect(verses.map((v) => v.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    const total = segmentTimings.reduce((n, t) => n + t.duration, 0);
    expect(verses[0].start).toBeCloseTo(0, 8);
    expect(verses[8].start + verses[8].duration).toBeCloseTo(total, 8);
    for (let i = 0; i < verses.length - 1; i++) {
      const end = verses[i].start + verses[i].duration;
      expect(end).toBeCloseTo(verses[i + 1].start, 8);
      expect(verses[i].duration).toBeGreaterThan(0);
    }

    // Verse 1 covers the narrator intro plus the LORD's words that belong to verse 1
    // (longer than segment 0 alone). Verse 7 covers narrator + LORD + narrator parts.
    expect(verses[0].duration).toBeGreaterThan(segmentTimings[0].duration);
    expect(verses[6].duration).toBeGreaterThan(segmentTimings[3].duration);

    const seen: number[] = [];
    const step = 0.01;
    for (let t = 0; t < total; t += step) {
      const n = activeVerseNumber(verses, t);
      if (seen.at(-1) !== n) seen.push(n);
    }
    // Include the final instant of the last verse.
    const last = activeVerseNumber(verses, total - 1e-6);
    if (seen.at(-1) !== last) seen.push(last);
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    expect(activeVerseNumber(verses, 0)).toBe(1);
    expect(activeVerseNumber(verses, verses[0].duration - 1e-6)).toBe(1);
    expect(activeVerseNumber(verses, verses[0].duration)).toBe(2);
    expect(activeVerseNumber([], 1)).toBe(-1);
  });

  it("highlights the whole verse in SyncedSpeechPassage, not a speaker turn", () => {
    const src = fs.readFileSync(path.join(path.resolve(__dirname, ".."), "src/components/SyncedSpeechPassage.tsx"), "utf8");
    const player = fs.readFileSync(path.join(path.resolve(__dirname, ".."), "src/components/ScenePlayer.tsx"), "utf8");
    expect(src).toMatch(/activeVerse === v\.number/);
    expect(src).toMatch(/className=\{isActive \? "speech-verse-active"/);
    expect(src).toMatch(/isActive \? "speech-seg-active"/);
    expect(src).toMatch(/data-active-verse=\{activeVerse\}/);
    expect(player).toMatch(/activeVerse=\{activeVerse\}/);
    expect(player).toMatch(/setActiveVerse\(activeVerseNumber/);
    expect(player).not.toMatch(/activeSegmentIndex/);
    expect(player).toMatch(/useState\(-1\)/);
  });
});
