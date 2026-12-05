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
    expect(luke.hasScenes).toBe(false);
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
