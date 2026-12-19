import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { SyncedSpeechPassage } from "@/components/SyncedSpeechPassage";
import { DivineSpeechLegend } from "@/components/scripture/JesusMark";
import { bsbBookChapter } from "@/lib/scripture/bsbGenesis";
import { DIVINE_SPEAKERS, speakerSegmentsForChapter } from "@/lib/scenes/narrationScripts";
import { findChapterAudio } from "@/lib/speech/audioMap";
import { godRunStarts, LORD_LIGHT, JESUS_AVATAR, showsWordBecameFlesh } from "@/lib/speech/jesusMark";
import { layoutVersesWithSpeakerMarks } from "@/lib/speech/sync";

const root = path.resolve(__dirname, "..");

function layoutFor(book: string, chapter: number) {
  const verses = bsbBookChapter(book, chapter)!.map((v) => ({ number: v.verse, text: v.text }));
  const segments = findChapterAudio(book, chapter)?.segments ?? speakerSegmentsForChapter(chapter, verses, book)!;
  return layoutVersesWithSpeakerMarks(verses, segments);
}

function render(book: string, chapter: number) {
  return renderToStaticMarkup(
    createElement(SyncedSpeechPassage, {
      verses: layoutFor(book, chapter),
      activeVerse: -1,
      redLetterSpeakers: DIVINE_SPEAKERS,
      verseReferencePrefix: `${book} ${chapter}`,
    }),
  );
}

describe("Word of God motif", () => {
  it("ships the light crop as a square image from the LORD card art, with no new art file elsewhere", async () => {
    expect(fs.existsSync(path.join(root, "public", LORD_LIGHT))).toBe(true);
    const meta = await sharp(path.join(root, "public", LORD_LIGHT)).metadata();
    expect(meta.width).toBe(meta.height);
    expect(fs.existsSync(path.join(root, "public/art/vignettes/char-the_lord.webp"))).toBe(true);
  });

  it("marks each run of the LORD's words in Genesis 1 with light, never a figure, not every line", () => {
    const layout = layoutFor("Genesis", 1);
    const lordParts = layout.flatMap((v) => v.parts).filter((p) => p.speaker === "the_lord").length;
    const starts = godRunStarts(layout);
    expect(starts.size).toBeGreaterThan(0);
    expect(starts.size).toBeLessThan(lordParts);
    const html = render("Genesis", 1);
    expect(html.match(/data-testid="god-light"/g)).toHaveLength(starts.size);
    expect(html).toContain(LORD_LIGHT);
    expect(html).not.toContain("data-testid=\"word-mark\"");
    expect(html).not.toContain("jesus-mark");
    // First run is labelled; repeats are decorative with screen-reader text.
    expect(html.match(/alt="The LORD speaking, shown as light"/g)).toHaveLength(1);
    expect(html.match(/<span class="sr-only">The LORD:<\/span>/g)).toHaveLength(starts.size - 1);
  });

  it("styles and marks the voice from heaven at the Luke 3 baptism", () => {
    const html = render("Luke", 3);
    expect(html).toMatch(/data-speaker="voice_from_heaven"[^>]*class="speech-red-letter"/);
    expect(html).toContain('data-speaker-mark="voice_from_heaven"');
    expect(html).toContain("A voice from heaven speaking, shown as light");
  });

  it("keeps Christ's gold cross and portrait in Luke, with a cross only for the boy Jesus", () => {
    const html = render("Luke", 2);
    expect(html).toContain('data-testid="child-jesus-mark"');
    expect(html).not.toContain(JESUS_AVATAR);
    const lukeTen = render("Luke", 10);
    expect(lukeTen).toContain(JESUS_AVATAR);
    expect(lukeTen).toContain('data-testid="jesus-cross"');
  });

  it("puts the cross and light together only on John 1:14", () => {
    const html = render("John", 1);
    expect(html.match(/data-testid="word-mark"/g)).toHaveLength(1);
    expect(html).toMatch(/<li[^>]*data-verse="14"[^>]*>(?:(?!<\/li>)[\s\S])*data-testid="word-mark"/);
    expect(render("John", 2)).not.toContain("word-mark");
    expect(render("Genesis", 1)).not.toContain("word-mark");
    expect(showsWordBecameFlesh(layoutFor("John", 1), "John 1")).toBe(true);
    expect(showsWordBecameFlesh(layoutFor("John", 1), "John 11")).toBe(false);
    expect(showsWordBecameFlesh(layoutFor("John", 1).filter((v) => v.number < 14), "John 1")).toBe(false);
  });

  it("decorative marks hide from assistive tech, the Word mark is one labelled image, and BSB text is unchanged", () => {
    const html = render("John", 1);
    expect(html).toMatch(/role="img" aria-label="Light and cross: the Word, Christ, became flesh"/);
    const text = (s: string) => s.replace(/<span class="sr-only">[^<]*<\/span>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
    const plain = text(html);
    for (const v of bsbBookChapter("John", 1)!) expect(plain).toContain(v.text.replace(/\s+/g, " "));
  });

  it("explains the marks in the legend", () => {
    const html = renderToStaticMarkup(createElement(DivineSpeechLegend, { hasLord: true, hasJesus: true, hasWord: true }));
    expect(html).toContain("ring of light");
    expect(html).toContain("where the Word became flesh");
  });

  it("styles the light ring in gold, with a night variant, and adds no tappable element", () => {
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toMatch(/\.god-light \{[^}]*border-radius: 50%[^}]*border: 1\.5px solid #c9a24a/);
    expect(css).toMatch(/html\[data-theme="night"\] \.god-light \{ border-color: #e2bd62/);
    const marks = fs.readFileSync(path.join(root, "src/components/scripture/JesusMark.tsx"), "utf8");
    expect(marks).not.toMatch(/<button|<a |onClick|tabIndex/);
  });
});
