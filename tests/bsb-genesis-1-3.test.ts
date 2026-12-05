import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  BSB_GENESIS_CHAPTER_COUNTS,
  BSB_GENESIS_SOURCE_URL,
  bsbGenesisChapter,
  versesForPassageLabel,
} from "@/lib/scripture/bsbGenesis";
import { handlePassageRequest } from "@/lib/scripture/passageRoute";

const root = path.resolve(__dirname, "..");
const req = (ref: string) => new Request(`http://x/api/passage?ref=${encodeURIComponent(ref)}`);

describe("official BSB Genesis 1–3", () => {
  it("stores verse counts 31, 25, and 24 from the official public-domain source", () => {
    expect(BSB_GENESIS_SOURCE_URL).toBe("https://bereanbible.com/bsb.txt");
    const file = JSON.parse(fs.readFileSync(path.join(root, "src/data/bsb-genesis-1-3.json"), "utf8"));
    expect(file._source).toBe("https://bereanbible.com/bsb.txt");
    expect(file._note).toMatch(/public domain/i);
    expect(file.chapters.map((c: { chapter: number; verses: unknown[] }) => [c.chapter, c.verses.length])).toEqual([
      [1, 31],
      [2, 25],
      [3, 24],
    ]);
    expect(bsbGenesisChapter(1)).toHaveLength(BSB_GENESIS_CHAPTER_COUNTS[1]);
    expect(bsbGenesisChapter(2)).toHaveLength(BSB_GENESIS_CHAPTER_COUNTS[2]);
    expect(bsbGenesisChapter(3)).toHaveLength(BSB_GENESIS_CHAPTER_COUNTS[3]);
    expect(bsbGenesisChapter(1)?.[0]?.text).toBe("In the beginning God created the heavens and the earth.");
    expect(bsbGenesisChapter(3)?.[23]?.verse).toBe(24);
  });

  it("resolves each v1 scene range and the full-chapter routes", () => {
    expect(versesForPassageLabel("Genesis 1:1-5")?.map((v) => v.verse)).toEqual([1, 2, 3, 4, 5]);
    expect(versesForPassageLabel("Genesis 1:6-13")).toHaveLength(8);
    expect(versesForPassageLabel("Genesis 1:14-25")).toHaveLength(12);
    expect(versesForPassageLabel("Genesis 1:26-31")).toHaveLength(6);
    expect(versesForPassageLabel("Genesis 2")).toHaveLength(25);
    expect(versesForPassageLabel("Genesis 3")).toHaveLength(24);
    expect(versesForPassageLabel("Genesis 3:23-24")?.map((v) => v.verse)).toEqual([23, 24]);
    expect(versesForPassageLabel("Genesis 12:1-9")).toHaveLength(9);
  });

  it("wires chapter and scene pages to the official text and drops the stub label", () => {
    const scene = fs.readFileSync(path.join(root, "src/app/scene/[id]/page.tsx"), "utf8");
    // The chapter page delegates its body to ChapterScripture (read-along or translation-aware text).
    const chapter =
      fs.readFileSync(path.join(root, "src/app/book/[slug]/[chapter]/page.tsx"), "utf8") +
      fs.readFileSync(path.join(root, "src/components/ChapterScripture.tsx"), "utf8");
    const hub = fs.readFileSync(path.join(root, "src/app/book/[slug]/page.tsx"), "utf8");
    const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    const provider = fs.readFileSync(path.join(root, "src/lib/scripture/bsbStubProvider.ts"), "utf8");
    expect(scene).toContain("fullChapterHref");
    expect(fs.readFileSync(path.join(root, "src/components/ScenePlayer.tsx"), "utf8")).toContain("continue-chapter");
    expect(scene).toContain("versesForPassageLabel");
    expect(chapter).toContain("`${hub}/${prev}`");
    expect(chapter).toContain("ScripturePane");
    expect(fs.readFileSync(path.join(root, "src/components/scripture/ScripturePane.tsx"), "utf8")).toContain("BsbPublicDomainNote");
    expect(hub).toContain("GenesisCarousel");
    expect(chapter).toContain("bundledBookBySlug");
    expect(provider).toContain('name: "Berean Standard Bible"');
    expect(provider).not.toMatch(/\(stub\)/);
    expect(layout).toContain("Scripture source: {provider.name}. {provider.attribution}");
    expect(layout).not.toMatch(/Berean Standard Bible \(stub\)/);
  });

  it("puts scripture on a solid parchment panel with explicit dark ink", () => {
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    const block = css.slice(css.indexOf(".scripture-text {"), css.indexOf(".scripture-verse-num"));
    expect(block).toMatch(/background:\s*var\(--panel-input\)/);
    expect(block).toMatch(/color:\s*var\(--text-reading\)/);
    expect(css).toContain("--panel-input: #fffaf0");
    expect(css).toContain("--text-reading: #241c14");
    expect(block).not.toMatch(/background:\s*transparent/);
    expect(css).toContain("--text-secondary: #4a3b2c");
    expect(block).toContain("color: var(--text-secondary)");
  });
});
