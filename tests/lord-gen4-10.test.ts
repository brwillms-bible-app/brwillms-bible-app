import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { speakerSegmentsForChapter } from "@/lib/scenes/narrationScripts";
import { bsbGenesisChapter } from "@/lib/scripture/bsbGenesis";
import { PD_TRANSLATION_IDS, pdChapter } from "@/lib/scripture/pdGenesis";
import { layoutVersesWithSegments, layoutVersesWithSpeakerMarks } from "@/lib/speech/sync";

const root = path.resolve(__dirname, "..");

function verses(chapter: number, translation: "bsb" | "kjv" | "web" | "asv" = "bsb") {
  const rows = translation === "bsb" ? bsbGenesisChapter(chapter)! : pdChapter(translation, chapter)!;
  return rows.map((row) => ({ number: row.verse, text: row.text }));
}

function lordSpans(chapter: number, translation: "bsb" | "kjv" | "web" | "asv" = "bsb") {
  const official = verses(chapter, "bsb");
  const segments = speakerSegmentsForChapter(chapter, official)!;
  const shown = verses(chapter, translation);
  const reference = layoutVersesWithSegments(official, segments);
  const layout = layoutVersesWithSpeakerMarks(shown, segments, reference);
  return layout.flatMap((verse) => verse.parts.filter((part) => part.speaker === "the_lord"));
}

describe("LORD lines on Genesis 4–10", () => {
  it("applies script speaker marks on chapters 4, 6, 7, 8, and 9 for BSB, KJV, WEB, and ASV", () => {
    for (const chapter of [4, 6, 7, 8, 9]) {
      const official = verses(chapter);
      const segments = speakerSegmentsForChapter(chapter, official);
      expect(segments, `segments ${chapter}`).toBeDefined();
      expect(segments!.some((segment) => segment.speaker === "the_lord"), `lord segment ${chapter}`).toBe(true);
      for (const translation of ["bsb", "kjv", "web", "asv"] as const) {
        const spans = lordSpans(chapter, translation);
        expect(spans.length, `${translation} Gen ${chapter}`).toBeGreaterThan(0);
        expect(spans.every((part) => part.text.trim().length > 0), `${translation} Gen ${chapter} empty`).toBe(true);
      }
    }
    expect(lordSpans(5).length).toBe(0);
    expect(lordSpans(10).length).toBe(0);
  });

  it("wires those marks onto chapter and scene pages without requiring audio", () => {
    const chapterPage = fs.readFileSync(path.join(root, "src/app/book/[slug]/[chapter]/page.tsx"), "utf8");
    expect(chapterPage).toContain("speakerSegmentsForChapter");
    const scripture = fs.readFileSync(path.join(root, "src/components/ChapterScripture.tsx"), "utf8");
    expect(scripture).toContain("redLetterSpeakers");
    expect(scripture).toContain("speakerSegments");
    const pane = fs.readFileSync(path.join(root, "src/components/scripture/ScripturePane.tsx"), "utf8");
    expect(pane).toContain("SyncedSpeechPassage");
    expect(pane).toContain("<DivineSpeechLegend");
    expect(fs.readFileSync(path.join(root, "src/components/scripture/JesusMark.tsx"), "utf8")).toContain("red-letter-legend");
    const player = fs.readFileSync(path.join(root, "src/components/ScenePlayer.tsx"), "utf8");
    expect(player).toContain("showSpeakerPassage");
  });
});
