import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { OT_REGISTRY, OT_REGISTRY_ALL } from "@/lib/otRegistry";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { sceneTeaching, TEACHING_BOOKS } from "@/lib/sceneTeaching";
import { findChapterAudio } from "@/lib/speech/audioMap";
import { findBook } from "@/lib/bible/books";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const load = (rel: string) => JSON.parse(read(rel)) as Record<string, unknown>;

function officialJoshuaVerses(): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of read("data/bsb-official.txt").split(/\r?\n/)) {
    const match = line.match(/^Joshua (\d+):(\d+)\t(.*)$/);
    if (match) map.set(`${match[1]}:${match[2]}`, match[3]);
  }
  return map;
}

describe("Joshua book build (disabled until approved)", () => {
  const index = load("src/data/books/joshua.json") as {
    enabled: boolean;
    name: string;
    subtitle: string;
    scenes: { id: string; status: string; thumbnail: string; reference: string; title: string }[];
    glance: { title: string; why: string; who: string[]; where: string[]; keyVerse: { ref: string; text: string } };
  };
  const pack = load("src/data/bsb-joshua.json") as {
    book: string;
    chapters: { chapter: number; verses: { verse: number; text: string }[] }[];
  };
  const teaching = load("src/data/scene-teaching/joshua.json") as {
    scenes: Record<string, { synopsis: string; whyItMatters: string; who: string[]; places: string[] }>;
  };
  const cast = load("src/data/cast/joshua.json") as { people: { id: string; name: string; sceneIds: string[] }[] };
  const otScenes = load("src/data/ot-scenes/joshua.json") as { scenes: unknown[] };

  it("stays behind the disabled flag and is hidden from hubs and the chapter reader", () => {
    expect(index.enabled).toBe(false);
    expect(OT_REGISTRY.some((book) => book.slug === "joshua")).toBe(false);
    expect(OT_REGISTRY_ALL.some((book) => book.slug === "joshua")).toBe(true);
    expect(getBookIndex("joshua")).toBeUndefined();
    expect(getRawBookIndex("joshua")).toBeUndefined();
  });

  it("has all 24 official BSB chapters, verbatim and unaltered", () => {
    const official = officialJoshuaVerses();
    expect(pack.book).toBe("Joshua");
    expect(pack.chapters.map((chapter) => chapter.chapter)).toEqual([...Array(24)].map((_, i) => i + 1));
    const info = findBook("Joshua")!;
    let count = 0;
    for (const chapter of pack.chapters) {
      expect(chapter.verses.length, `Joshua ${chapter.chapter}`).toBe(info.chapterVerses[chapter.chapter - 1]);
      chapter.verses.forEach((verse, i) => {
        expect(verse.verse).toBe(i + 1);
        expect(verse.text).toBe(official.get(`${chapter.chapter}:${verse.verse}`));
        count += 1;
      });
    }
    expect(count).toBe(658);
    expect(count).toBe(official.size);
  });

  it("lists 20 coming-soon scenes with teaching and a roster, and no playable art yet", () => {
    expect(index.name).toBe("Joshua");
    expect(index.subtitle).toBe("Into the Land");
    expect(index.scenes).toHaveLength(20);
    expect(index.glance.title).toBe("Joshua, a Story of Promises Kept");
    expect(index.glance.why.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(index.glance.keyVerse.ref).toBe("Joshua 1:9");
    const official = officialJoshuaVerses();
    expect(index.glance.keyVerse.text).toBe(official.get("1:9"));
    expect(otScenes.scenes).toEqual([]);
    expect(Object.keys(teaching.scenes).sort()).toEqual(index.scenes.map((s) => s.id).sort());
    expect(TEACHING_BOOKS).toContain("joshua");
    for (const scene of index.scenes) {
      expect(scene.status).toBe("coming-soon");
      expect(scene.thumbnail).toBe("");
      expect(scene.reference).toMatch(/^Joshua \d+:/);
      expect(sceneTeaching("joshua", scene.id)?.synopsis.length).toBeGreaterThan(0);
    }
    expect(cast.people).toHaveLength(9);
    expect(cast.people.map((p) => p.id)).toEqual([
      "joshua",
      "rahab",
      "the-two-spies",
      "the-priests",
      "the-commander-of-the-lords-army",
      "achan",
      "the-gibeonites",
      "caleb",
      "eleazar",
    ]);
  });

  it("has no chapter or scene narration recorded (only the short OT-synopsis clip exists)", () => {
    for (let chapter = 1; chapter <= 24; chapter += 1) {
      expect(findChapterAudio("Joshua", chapter), `Joshua ${chapter}`).toBeUndefined();
    }
    const audio = load("src/data/audio.json") as { chapters?: { passage: string }[]; entries?: { passage: string }[] };
    const mentions = [...(audio.chapters ?? []), ...(audio.entries ?? [])].filter((entry) =>
      /\bJoshua\b/.test(entry.passage),
    );
    expect(mentions).toEqual([]);
    expect(fs.existsSync(path.join(root, "public/audio/ot-books/joshua.m4a"))).toBe(true);
  });
});
