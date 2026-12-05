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

  it("lists 26 illustrated scenes covering all 24 chapters, with teaching, playable rows and a roster", () => {
    expect(index.name).toBe("Joshua");
    expect(index.subtitle).toBe("Into the Land");
    expect(index.scenes).toHaveLength(26);
    expect(index.glance.title).toBe("Joshua, a Story of Promises Kept");
    expect(index.glance.why.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(index.glance.keyVerse.ref).toBe("Joshua 1:9");
    const official = officialJoshuaVerses();
    expect(index.glance.keyVerse.text).toBe(official.get("1:9"));
    expect(Object.keys(teaching.scenes).sort()).toEqual(index.scenes.map((s) => s.id).sort());
    expect(TEACHING_BOOKS).toContain("joshua");
    const rows = (otScenes.scenes as { id: string; image: string; book: string; passage: string }[]);
    expect(rows.map((r) => r.id)).toEqual(index.scenes.map((s) => s.id));
    const chapters = new Set<number>();
    for (const scene of index.scenes) {
      expect(scene.status).toBe("built");
      expect(scene.thumbnail).toBe(`/art/joshua/${scene.id}.jpg`);
      expect(fs.existsSync(path.join(root, "public", scene.thumbnail)), scene.thumbnail).toBe(true);
      const row = rows.find((r) => r.id === scene.id)!;
      expect(row.image).toBe(scene.thumbnail);
      expect(row.book).toBe("Joshua");
      expect(row.passage).toBe(scene.reference);
      const m = scene.reference.match(/^Joshua (\d+):\d+(?:-(?:(\d+):)?\d+)?$/)!;
      expect(m, scene.reference).toBeTruthy();
      for (let c = Number(m[1]); c <= Number(m[2] ?? m[1]); c += 1) chapters.add(c);
      expect(sceneTeaching("joshua", scene.id)?.synopsis.length).toBeGreaterThan(0);
    }
    expect([...chapters].sort((a, b) => a - b)).toEqual([...Array(24)].map((_, i) => i + 1));
    for (const id of [
      "joshua-thirty-one-kings",
      "joshua-the-land-that-remains",
      "joshua-judahs-inheritance",
      "joshua-the-sons-of-joseph",
      "joshua-the-daughters-of-zelophehad",
      "joshua-the-last-allotments",
    ]) {
      expect(index.scenes.some((s) => s.id === id), id).toBe(true);
    }
    expect(cast.people).toHaveLength(15);
    for (const person of cast.people) {
      for (const id of person.sceneIds) expect(index.scenes.some((s) => s.id === id), `${person.id} ${id}`).toBe(true);
    }
  });

  it("quotes in the teaching are verbatim BSB and the seven hard-passage drafts are unchanged", () => {
    const official = officialJoshuaVerses();
    const all = [...official.values()].join(" ");
    for (const [id, t] of Object.entries(teaching.scenes)) {
      const text = [t.synopsis, t.whyItMatters].join(" ");
      for (const m of text.matchAll(/"([^"]+)"/g)) expect(all.includes(m[1]), `${id}: ${m[1]}`).toBe(true);
    }
    expect(teaching.scenes["joshua-the-walls-of-jericho"].synopsis).toContain("killing man and woman, young and old");
    expect(teaching.scenes["joshua-achans-sin"].synopsis).toContain("stones Achan and his household");
    expect(teaching.scenes["joshua-victory-at-ai"].synopsis).toContain("twelve thousand");
    expect(teaching.scenes["joshua-the-land-is-taken"].whyItMatters).toContain("Genesis 15:16");
    expect(teaching.scenes["joshua-rahab-hides-the-spies"].synopsis).toContain("Rahab hides them on her roof");
    expect(teaching.scenes["joshua-the-gibeonite-deception"].synopsis).toContain("keep their oath");
    expect(teaching.scenes["joshua-the-sun-stands-still"].synopsis).toContain("hailstones");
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
