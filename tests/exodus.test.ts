import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { OT_REGISTRY } from "@/lib/otRegistry";

const root = path.resolve(__dirname, "..");
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));

const book = readJson("src/data/books/exodus.json");
const otScenes = readJson("src/data/ot-scenes/exodus.json").scenes as { id: string; image: string }[];
const scripts = readJson("src/data/narration-scripts/exodus.json").scenes as { sceneId: string }[];
const cards = readJson("src/data/cards/exodus.json").cards as { id: string; sceneId: string; portrait?: string }[];
const bsb = readJson("src/data/bsb-exodus.json").chapters as { chapter: number; verses: { verse: number; text: string }[] }[];

describe("Exodus book", () => {
  it("is enabled in the OT registry", () => {
    expect(OT_REGISTRY.map((b) => b.slug)).toContain("exodus");
    expect(getRawBookIndex("exodus")?.glance?.keyVerse.ref).toBe("Exodus 20:2");
  });

  it("has 63 scenes aligned with the narration scripts, in order", () => {
    const ids = book.scenes.map((s: { id: string }) => s.id);
    expect(ids).toHaveLength(63);
    expect(new Set(ids).size).toBe(63);
    expect(scripts.map((s) => s.sceneId)).toEqual(ids);
    expect(otScenes.map((s) => s.id)).toEqual(ids);
  });

  it("every scene is built with a painting on disk", () => {
    for (const s of book.scenes as { id: string; status: string; thumbnail: string }[]) {
      expect(s.status, s.id).toBe("built");
      expect(fs.existsSync(path.join(root, "public", s.thumbnail)), s.thumbnail).toBe(true);
    }
  });

  it("has 84 unique cards, each with a front image on disk and a known scene", () => {
    const sceneIds = new Set(book.scenes.map((s: { id: string }) => s.id));
    expect(cards).toHaveLength(84);
    expect(new Set(cards.map((c) => c.id)).size).toBe(84);
    for (const c of cards) {
      expect(sceneIds.has(c.sceneId), c.id).toBe(true);
      expect(c.portrait, c.id).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", c.portrait!)), c.portrait).toBe(true);
    }
  });

  it("has its three maps and routes, and no tabernacle diagram", () => {
    for (const id of ["exodus-egypt", "exodus-wilderness", "exodus-sinai"]) expect(maps[id], id).toBeTruthy();
    for (const id of ["exodus-egypt-to-midian", "exodus-rameses-to-the-sea", "exodus-sea-to-sinai"]) expect(routes[id], id).toBeTruthy();
    expect(book.media.some((m: { kind: string }) => m.kind === "diagram")).toBe(false);
  });

  it("BSB text is verbatim against the BSB source (all 1213 verses)", () => {
    const src = new Map<string, string>();
    for (const line of fs.readFileSync(path.join(root, "tests/fixtures/bsb-exodus-source.tsv"), "utf8").split(/\r?\n/)) {
      const m = line.match(/^Exodus (\d+:\d+)\t(.*)$/);
      if (m) src.set(m[1], m[2].trim());
    }
    let n = 0;
    for (const ch of bsb) for (const v of ch.verses) {
      expect(v.text, `${ch.chapter}:${v.verse}`).toBe(src.get(`${ch.chapter}:${v.verse}`));
      n++;
    }
    expect(bsb).toHaveLength(40);
    expect(n).toBe(src.size);
  });
});
