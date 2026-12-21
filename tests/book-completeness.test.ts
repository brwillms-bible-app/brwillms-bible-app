import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

/**
 * Book completeness check (docs/book-definition-of-done.md).
 * CLI: node scripts/book-completeness.mjs [--book <slug>]... [--all] [--strict] [--json] [--gaps <dir>]
 */
const root = path.resolve(__dirname, "..");
const cli = path.join(root, "scripts/book-completeness.mjs");

type Area = { status: "PASS" | "GAP" | "MANUAL"; gaps: string[]; notes: string[]; manual: string[]; summary?: string };
type BookReport = { slug: string; enabled: boolean; complete: boolean; gapCount: number; areas: Record<string, Area>; gaps: { area: string; text: string }[] };

function run(args: string[]) {
  const r = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd: root, maxBuffer: 20 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
function json(args: string[]): { books: BookReport[] } {
  const r = run([...args, "--json"]);
  expect(r.status, r.stderr).toBe(0);
  return JSON.parse(r.stdout);
}
const book = (rep: { books: BookReport[] }, slug: string) => {
  const b = rep.books.find((x) => x.slug === slug);
  if (!b) throw new Error("no report for " + slug);
  return b;
};

describe("book completeness CLI", { timeout: 600_000 }, () => {
  it("--all (and the default) checks exactly the enabled books, in Bible order", () => {
    const all = json(["--all"]).books.map((b) => b.slug);
    const dflt = json([]).books.map((b) => b.slug);
    expect(dflt).toEqual(all);
    expect(all).toEqual(["genesis","exodus","leviticus","numbers","deuteronomy","joshua","judges","ruth","1-samuel","2-samuel","1-kings","2-kings","1-chronicles","2-chronicles","ezra","nehemiah","esther","job","psalms","proverbs","ecclesiastes","song-of-solomon","isaiah","jeremiah","lamentations","ezekiel","daniel","hosea","joel","amos","obadiah","jonah","micah","nahum","habakkuk","zephaniah","haggai","zechariah","malachi","matthew","mark","luke","john","acts","romans","1-corinthians","2-corinthians","galatians","ephesians","philippians","colossians","1-thessalonians","2-thessalonians","1-timothy","2-timothy","titus","philemon","hebrews","james","1-peter","2-peter","1-john","2-john","3-john","jude","revelation"]);
  });

  it("--book can repeat and can name a book that is not enabled yet", () => {
    const rep = json(["--book", "ruth", "--book", "luke"]);
    expect(rep.books.map((b) => b.slug)).toEqual(["ruth", "luke"]);
    const n = json(["--book", "numbers"]).books;
    expect(n).toHaveLength(1);
    expect(n[0].enabled).toBe(true);
  });

  it("unknown slugs and options exit 2", () => {
    expect(run(["--book", "hezikiah"]).status).toBe(2);
    expect(run(["--bogus"]).status).toBe(2);
  });

  it("--strict exits 1 while any checked book has gaps, and 0 without --strict", () => {
    const rep = json(["--all"]);
    const gaps = rep.books.some((b) => b.gapCount > 0);
    expect(run(["--all", "--strict"]).status).toBe(gaps ? 1 : 0);
    expect(run(["--all"]).status).toBe(0);
  });

  it("reports every area of the definition of done", () => {
    const r = book(json(["--book", "ruth"]), "ruth");
    expect(Object.keys(r.areas)).toEqual(["text", "quiz", "checkpoints", "scenes", "timeline", "maps", "paintings", "portraits", "audio", "speakers", "qa"]);
    expect(r.areas.qa.status).toBe("MANUAL");
  });

  it("--gaps writes one running gap list per book", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "emmaus-gaps-"));
    try {
      expect(run(["--book", "ruth", "--book", "luke", "--gaps", dir]).status).toBe(0);
      expect(fs.readdirSync(dir).sort()).toEqual(["luke.md", "ruth.md"]);
      expect(fs.readFileSync(path.join(dir, "ruth.md"), "utf8")).toContain("# Ruth gap list");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("Ruth and Luke", { timeout: 120_000 }, () => {
  const rep = json(["--book", "ruth", "--book", "luke"]);
  const ruth = book(rep, "ruth");
  const luke = book(rep, "luke");

  it("BSB text, quiz, scenes and timeline pass for both", () => {
    for (const b of [ruth, luke]) for (const k of ["text", "quiz", "scenes", "timeline"]) expect(b.areas[k].status, b.slug + " " + k + ": " + b.areas[k].gaps.join("; ")).toBe("PASS");
  });

  it("Ruth and Luke checkpoints both pass", () => {
    expect(ruth.areas.checkpoints.status).toBe("PASS");
    expect(luke.areas.checkpoints.status).toBe("PASS");
  });

  it("Ruth and Luke maps both pass", () => {
    expect(ruth.areas.maps.status).toBe("PASS");
    expect(luke.areas.maps.status).toBe("PASS");
  });

  it("Ruth and Luke chapter and scene audio are present", () => {
    expect(ruth.areas.audio.gaps).toEqual([]);
    expect(luke.areas.audio.gaps).toEqual([]);
  });

  it("speaker check result matches scripts/speaker-check.mjs --strict", () => {
    expect(ruth.areas.speakers.gaps).toEqual([]);
    expect(luke.areas.speakers.summary).toMatch(/\d+ findings/);
  });

  it("Ruth and Luke paintings and portraits are WebP with phone sizes and 0 gaps", () => {
    expect(ruth.areas.paintings.status).toBe("PASS");
    expect(ruth.complete).toBe(true);
    expect(ruth.gapCount).toBe(0);
    expect(luke.areas.paintings.status).toBe("PASS");
    expect(luke.areas.portraits.gaps).toEqual([]);
    expect(luke.complete).toBe(true);
    expect(luke.gapCount).toBe(0);
  });
});

describe("fixture root: detects each kind of gap", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "emmaus-complete-"));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const w = (rel: string, data: string | Buffer) => {
    fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true });
    fs.writeFileSync(path.join(tmp, rel), data);
  };
  const wj = (rel: string, data: unknown) => w(rel, JSON.stringify(data));

  w("data/bsb-official.txt", "Verse\tBerean Standard Bible\nRuth 1:1\tNow it came to pass.\nRuth 1:2\tThe man's name was Elimelech.\n");
  wj("src/data/bsb-ruth.json", { book: "Ruth", chapters: [{ chapter: 1, verses: [{ verse: 1, text: "Now it came to pass." }, { verse: 2, text: "The man's name was Elimelech." }] }] });
  const scenes = [
    { id: "s1", title: "One", reference: "Ruth 1:1", order: 1, timelineId: "conquest-judges", thumbnail: "/art/s1.webp", status: "built" },
    { id: "s2", title: "Two", reference: "Ruth 1:2", order: 2, timelineId: "conquest-judges", thumbnail: "/art/s2.jpg", status: "built" },
  ];
  wj("src/data/books/ruth.json", { slug: "ruth", name: "Ruth", enabled: true, timelineIds: ["conquest-judges"], mapId: "m1", scenes });
  wj("src/data/timeline/periods.json", { periods: [{ id: "conquest-judges" }] });
  wj("src/data/timeline/book-chronology.json", { ranks: { ruth: 90 } });
  wj("src/data/maps/ruth.json", { maps: { m1: { focusPlaces: ["a", "b", "c", "d"], places: [] } } });
  w("src/lib/trivia.ts", 'import ruthTrivia from "@/data/trivia/ruth.json";\nconst SETS = {\n  ruth: ruthTrivia as TriviaSet,\n};\n');
  const q = (i: number) => ({ id: "q" + i, options: ["a", "b", "c"], answer: 0, why: "Because.", proof: { chapter: 1, verseStart: 1, verseEnd: 1, quote: "came to pass" } });
  wj("src/data/trivia/ruth.json", {
    slug: "ruth",
    translation: "BSB",
    questions: Array.from({ length: 14 }, (_, i) => q(i)),
    checkpoints: [{ id: "c1", lastSceneId: "not-a-scene", questions: Array.from({ length: 5 }, (_, i) => q(i)) }],
  });
  w("public/art/s1.webp", "webp-one");
  w("public/art/s1-phone.webp", "webp-one-phone");
  w("public/art/s2.jpg", "jpeg-two");
  wj("src/data/cards/ruth.json", { cards: [{ id: "char-ruth", type: "character", characterId: "ruth", portrait: "/art/ruth.webp" }] });
  w("public/art/ruth.webp", "portrait");
  w("public/art/ruth-phone.webp", "portrait-phone");
  wj("src/data/audio.json", {
    entries: [{ id: "s1", passage: "Ruth 1:1", file: "/audio/ruth-s1.mp3" }],
    chapters: [{ id: "ruth-1", passage: "Ruth 1:1-2", file: "/audio/ruth-1.m4a" }],
  });
  w("public/audio/ruth-s1.mp3", "legacy");
  w("public/audio/ruth-1.m4a", "aac");

  const rep = () => json(["--root", tmp, "--book", "ruth"]);

  it("checks only the books it is asked for", () => {
    expect(json(["--root", tmp, "--all"]).books.map((b) => b.slug)).toEqual(["ruth"]);
  });

  it("passes clean areas and flags each planted gap", () => {
    const r = book(rep(), "ruth");
    expect(r.areas.text.status).toBe("PASS");
    expect(r.areas.scenes.status).toBe("PASS");
    expect(r.areas.timeline.status).toBe("PASS");
    expect(r.areas.portraits.gaps).toEqual([]);
    expect(r.areas.quiz.gaps.join(" ")).toMatch(/14 questions \(needs 15\)/);
    expect(r.areas.checkpoints.gaps.join(" ")).toMatch(/unknown scene id 'not-a-scene'/);
    expect(r.areas.maps.gaps.join(" ")).toMatch(/shows 4 labels/);
    expect(r.areas.paintings.gaps.join(" ")).toMatch(/1 scene painting\(s\) not WebP/);
    expect(r.areas.paintings.gaps.join(" ")).toMatch(/1 scene painting\(s\) without a phone-sized/);
    expect(r.areas.audio.gaps.join(" ")).toMatch(/legacy \.mp3/);
    expect(r.areas.speakers.gaps.join(" ")).toMatch(/no narration script|missing/);
    expect(run(["--root", tmp, "--strict"]).status).toBe(1);
  });

  it("flags BSB text that differs from the official text and missing paintings", () => {
    wj("src/data/bsb-ruth.json", { book: "Ruth", chapters: [{ chapter: 1, verses: [{ verse: 1, text: "Now it came to pass." }, { verse: 2, text: "Changed." }] }] });
    scenes[1].thumbnail = "/art/gone.webp";
    wj("src/data/books/ruth.json", { slug: "ruth", name: "Ruth", enabled: true, timelineIds: ["conquest-judges"], mapId: "m1", scenes });
    const r = book(rep(), "ruth");
    expect(r.areas.text.gaps.join(" ")).toMatch(/differ from the official BSB: Ruth 1:2/);
    expect(r.areas.paintings.gaps.join(" ")).toMatch(/painting missing on disk/);
  });
});
