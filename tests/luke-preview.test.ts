import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formalBookTitle } from "@/lib/carouselLabel";
import { getBookIndex } from "@/lib/books";
import { NT_BOOKS } from "@/lib/ntBooks";
import { resolveActiveBook } from "@/lib/activeBook";
import {
  BSB_LUKE_CHAPTER_COUNTS,
  bsbBookChapter,
  bundledBookBySlug,
  versesForPassageLabel,
} from "@/lib/scripture/bsbGenesis";
import { DIVINE_SPEAKERS, lukeScriptForChapter, speakerSegmentsForChapter } from "@/lib/scenes/narrationScripts";
import { findChapterAudio, findAudioEntry, staticSpeechFile } from "@/lib/speech/audioMap";
import { reconstructBsbText } from "@/lib/speech/segments";
import { findSceneAudio } from "@/lib/speech/chapterClip";
import { getScene } from "@/lib/content";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { isPlayableSceneInV1Nav } from "@/lib/v1Scope";

const root = path.join(__dirname, "..");
const publicAudio = path.join(root, "public/audio");

describe("Luke private preview: official BSB text and listen on chapters 1–12 only", () => {
  it("bundles official BSB Luke 1–24 with exact verse counts and no ESV", () => {
    expect(bundledBookBySlug("luke")?.lastChapter).toBe(24);
    for (const [ch, count] of Object.entries(BSB_LUKE_CHAPTER_COUNTS)) {
      expect(bsbBookChapter("Luke", Number(ch)), `Luke ${ch}`).toHaveLength(count);
    }
    expect(bsbBookChapter("Luke", 1)![0].text).toMatch(/Theophilus|account of the things/);
    expect(versesForPassageLabel("Luke 2:8-14")).toHaveLength(7);
    const raw = fs.readFileSync(path.join(root, "src/data/bsb-luke.json"), "utf8");
    expect(raw).toContain("bereanbible.com");
    expect(raw).not.toMatch(/English Standard Version|Crossway/);
  });

  it("wires chapter audio only for Luke 1–12, with files on disk and safe paths", () => {
    for (let n = 1; n <= 12; n += 1) {
      const entry = findChapterAudio("Luke", n);
      expect(entry, `Luke ${n} audio`).toBeDefined();
      const file = staticSpeechFile(entry!);
      expect(file).toMatch(/^\/audio\/luke-\d+-\d+-\d+\.m4a$/);
      expect(fs.existsSync(path.join(root, "public", file!))).toBe(true);
    }
    for (let n = 13; n <= 24; n += 1) {
      expect(findChapterAudio("Luke", n), `Luke ${n} should have no audio yet`).toBeUndefined();
    }
  });

  it("remaps Luke 2:49 to child_jesus and never uses Bradley or Kai or Chris for that verse", () => {
    const script = lukeScriptForChapter(2);
    expect(script?.segments.some((s) => s.speaker === "child_jesus")).toBe(true);
    const fortyNine = script!.segments.filter((s) => String(s.verses).includes("49"));
    expect(fortyNine.filter((s) => s.quoted).every((s) => s.speaker === "child_jesus")).toBe(true);
    expect(fortyNine.every((s) => s.speaker !== "jesus")).toBe(true);
    expect(DIVINE_SPEAKERS).toContain("child_jesus");
    const audio = findChapterAudio("Luke", 2);
    const audio49 = audio!.segments.filter((s) => String(s.verses).includes("49") && s.quoted);
    expect(audio49.length).toBeGreaterThan(0);
    expect(audio49.every((s) => s.speaker === "child_jesus")).toBe(true);
  });

  it("keeps official BSB wording in the Luke 2 chapter script", () => {
    const verses = bsbBookChapter("Luke", 2)!;
    const segments = speakerSegmentsForChapter(
      2,
      verses.map((verse) => ({ number: verse.verse, text: verse.text })),
      "Luke",
    );
    expect(segments).toBeDefined();
    const joined = verses.filter((v) => v.text).map((v) => v.text).join(" ");
    expect(reconstructBsbText(segments!)).toBe(joined);
  });

  it("lists Luke on the New Testament row and opens a chapter reader from home", () => {
    expect(NT_BOOKS.map((b) => b.slug)).toContain("luke");
    const luke = resolveActiveBook({ focusedBookId: "luke" });
    expect(luke.slug).toBe("luke");
    expect(luke.hasChapterReader).toBe(true);
    // Luke now has scene pages (John coexist model), but the home CTA still opens the chapter reader.
    expect(luke.hasScenes).toBe(true);
    expect(luke.ctaHref).toBe("/book/luke/1");
    expect(luke.hubHref).toBe("/book/luke");
    expect(getBookIndex("luke")?.name).toBe("Luke");
    expect(formalBookTitle("Luke")).toBe("The Gospel of Luke");
    expect(fs.readFileSync(path.join(root, "src/components/book/BookHubClient.tsx"), "utf8")).toContain("ChapterIndex");
  });

  it("does not ship scene audio files for unrecorded later scenes, and listen lookups stay file-backed", () => {
    expect(fs.existsSync(path.join(publicAudio, "luke-the-prodigal-son.m4a"))).toBe(false);
    expect(findAudioEntry("Luke 15:11-32")).toBeUndefined();
    const first = findAudioEntry("Luke 1:1-4");
    expect(first?.entry.kind).toBe("tts-segments");
    expect("file" in (first?.entry ?? {}) && staticSpeechFile(first!.entry)).toBe("/audio/luke-theophilus.m4a");
  });
});

describe("Luke scene pages (John coexist model): audio reuse for 1–12, text only for 13–24", () => {
  const lukeIndex = JSON.parse(fs.readFileSync(path.join(root, "src/data/books/luke.json"), "utf8")) as {
    scenes: { id: string; reference: string; status: string; thumbnail: string }[];
  };
  const chapterOf = (ref: string) => Number(/^Luke (\d+):/.exec(ref)![1]);

  it("adds all 83 scenes from the Luke narration scripts, in order, beside the chapter reader", () => {
    const scripts = JSON.parse(fs.readFileSync(path.join(root, "src/data/narration-scripts/luke.json"), "utf8")) as {
      scenes: { sceneId: string; passage: string }[];
    };
    expect(lukeIndex.scenes).toHaveLength(83);
    expect(lukeIndex.scenes.map((s) => [s.id, s.reference])).toEqual(scripts.scenes.map((s) => [s.sceneId, s.passage]));
    expect(lukeIndex.scenes.every((s) => s.status === "built")).toBe(true);
    for (const s of lukeIndex.scenes) expect(getScene(s.id)?.book, s.id).toBe("Luke");
    expect(fs.readFileSync(path.join(root, "src/components/book/BookHubClient.tsx"), "utf8")).toContain("ChapterIndex");
  });

  it("gives every Luke scene teaching: synopsis, Why it matters, and 5W+H", () => {
    for (const s of lukeIndex.scenes) {
      const t = sceneTeaching("luke", s.id);
      expect(t, s.id).toBeDefined();
      for (const field of ["synopsis", "whyItMatters", "when", "what", "why", "how"] as const) expect(t![field], `${s.id} ${field}`).toBeTruthy();
      expect(t!.who.length, s.id).toBeGreaterThan(0);
    }
  });

  it("reuses the 45 existing scene recordings for chapters 1–12 without splitting or re-timing", () => {
    const early = lukeIndex.scenes.filter((s) => chapterOf(s.reference) <= 12);
    expect(early).toHaveLength(45);
    for (const s of early) {
      const found = findSceneAudio(s.reference);
      expect(found, s.id).toBeDefined();
      const file = staticSpeechFile(found!.entry);
      expect(file, s.id).toBe(`/audio/${s.id}.m4a`);
      expect(fs.existsSync(path.join(root, "public", file!)), file).toBe(true);
    }
  });

  it("has no audio at all for chapters 13–24: no files, no lookups, no Listen control, no 'coming' note", () => {
    const late = lukeIndex.scenes.filter((s) => chapterOf(s.reference) >= 13);
    expect(late).toHaveLength(38);
    for (const s of late) {
      expect(findSceneAudio(s.reference), s.id).toBeUndefined();
      expect(fs.existsSync(path.join(publicAudio, `${s.id}.m4a`)), s.id).toBe(false);
    }
    const page = fs.readFileSync(path.join(root, "src/app/scene/[id]/page.tsx"), "utf8");
    expect(page).toContain('const noListen = bookSlug === "luke" && !audio;');
    expect(page).toContain("noListen={noListen}");
    const player = fs.readFileSync(path.join(root, "src/components/ScenePlayer.tsx"), "utf8");
    expect(player).toContain("const listenHidden = (noListen || textOnly) && !hasNarration;");
    expect(player).toContain("{listenHidden && noListen ? null :");
    // No "Tap Listen" hints where there is no Listen control.
    expect(player).toContain("settings.ambientSounds && ambientType && !listenHidden");
    expect((getBookIndex("luke") as { textOnly?: boolean } | undefined)?.textOnly).not.toBe(true);
  });

  it("keeps the hidden shepherds-angels scene out of navigation (it overlaps luke-nativity)", () => {
    expect(isPlayableSceneInV1Nav({ id: "shepherds-angels" })).toBe(false);
    expect(isPlayableSceneInV1Nav({ id: "luke-nativity" })).toBe(true);
    expect(lukeIndex.scenes.some((s) => s.id === "shepherds-angels")).toBe(false);
  });
});
