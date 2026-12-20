import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getTopicDetail, isCrisisTopicSlug, searchTopics } from "@/lib/topics/naves";
import { keywordSearch } from "@/lib/verseJumpSearch";
import TopicPage from "@/app/topics/[slug]/page";

const root = path.resolve(__dirname, "..");

/** Exact BSB verse text straight from the repo's official BSB file. */
function bsb(book: string, ch: number, v: number): string {
  const text = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    if (line.slice(0, tab).trim() === book + " " + ch + ":" + v) return line.slice(tab + 1).trim();
  }
  throw new Error("missing " + book);
}

describe("Nave's count math & cross-surface consistency", () => {
  it("open + coming-soon always equals the mapped total, on every topic", () => {
    const ds = JSON.parse(fs.readFileSync(path.join(root, "data/naves-topics.json"), "utf8")) as { topics: { slug: string }[] };
    let checked = 0;
    for (const t of ds.topics) {
      const d = getTopicDetail(t.slug);
      if (!d) continue;
      expect(d.openBookRefCount + d.comingSoonRefCount).toBe(d.refCount);
      checked++;
    }
    expect(checked).toBe(ds.topics.length);
  });

  it("Forgiveness counts add up (44 = open + coming-soon) and the full index is rendered", () => {
    const d = getTopicDetail("forgiveness")!;
    expect(d.refCount).toBe(44);
    expect(d.openBookRefCount + d.comingSoonRefCount).toBe(44);
    expect(d.shownRefCount).toBe(44);
    const rendered = d.subtopics.flatMap((s) => s.refs);
    expect(rendered.length).toBe(44);
    expect(rendered.filter((v) => v.isOpenBook).length).toBe(d.openBookRefCount);
  });

  it("the /on-your-mind preview panel reports the same counts as /topics/<slug>", () => {
    for (const slug of ["forgiveness", "grief", "fear", "prayer", "faith", "anxiety", "despair"]) {
      const full = getTopicDetail(slug)!;
      const panel = getTopicDetail(slug, { maxTotalRefs: 24 })!;
      expect(panel.refCount).toBe(full.refCount);
      expect(panel.openBookRefCount).toBe(full.openBookRefCount);
      expect(panel.comingSoonRefCount).toBe(full.comingSoonRefCount);
      const hit = searchTopics(slug, 5).find((t) => t.slug === slug);
      if (hit) {
        expect(hit.refCount).toBe(full.refCount);
        expect(hit.openBookRefCount).toBe(full.openBookRefCount);
      }
    }
  });
});

describe("Curated Start here boxes", () => {
  const cases: Record<string, string[]> = {
    grief: ["Psalms 34:18", "Matthew 5:4", "John 11:35", "Revelation 21:4", "2 Corinthians 1:3–4"],
    fear: ["Isaiah 41:10", "Psalms 23:4", "Psalms 56:3", "2 Timothy 1:7", "John 14:27"],
    anxiety: ["Philippians 4:6–7", "Matthew 6:34", "1 Peter 5:7", "Psalms 94:19"],
    care: ["Philippians 4:6–7", "Matthew 6:34", "1 Peter 5:7", "Psalms 94:19"],
    despair: ["Psalms 42:11", "Lamentations 3:22–23", "Romans 8:38–39", "Isaiah 40:31"],
    despondency: ["Psalms 42:11", "Lamentations 3:22–23", "Romans 8:38–39", "Isaiah 40:31"],
    forgiveness: ["1 John 1:9", "Psalms 103:12", "Ephesians 4:32", "Matthew 6:14–15", "Luke 23:34"],
  };
  for (const [slug, labels] of Object.entries(cases)) {
    it(slug + " has a 3–5 verse Start here box with exact BSB wording", () => {
      const d = getTopicDetail(slug)!;
      expect(d.startHere).toBeDefined();
      expect(d.startHere!.refs.map((v) => v.label)).toEqual(labels);
      expect(d.startHere!.refs.length).toBeGreaterThanOrEqual(3);
      expect(d.startHere!.refs.length).toBeLessThanOrEqual(5);
      for (const v of d.startHere!.refs) {
        const vs = v.ref.vs!;
        const ve = v.ref.ve ?? vs;
        const bookName = v.bookName === "Psalms" ? "Psalm" : v.bookName === "Song of Songs" ? "Song of Solomon" : v.bookName;
        const expected = [];
        for (let x = vs; x <= ve; x++) expected.push(bsb(bookName, v.ref.c, x));
        expect(v.text).toBe(expected.join(" "));
        expect(v.href).toMatch(v.isOpenBook ? /^\/book\// : /^\/read\//);
      }
      // The full 1896 index is still present underneath.
      expect(d.subtopics.length).toBeGreaterThan(0);
    });
  }
});

describe("Study notes on Nave's 1896 index", () => {
  it("marks surprising verses and archaic headings with numbered notes", () => {
    const forg = getTopicDetail("forgiveness")!;
    const exo = forg.subtopics.flatMap((s) => s.refs).filter((v) => v.bookSlug === "exodus" && v.ref.c === 23);
    expect(exo.length).toBeGreaterThan(0);
    expect(exo.every((v) => (v.noteNumbers?.length ?? 0) > 0)).toBe(true);

    const grief = getTopicDetail("grief")!;
    const hs = grief.subtopics.find((s) => /Holy Spirit/.test(s.label))!;
    expect(hs.noteNumbers?.length).toBe(1);

    const fear = getTopicDetail("fear")!;
    const rev = fear.subtopics.find((s) => s.label === "Reverence")!;
    expect(rev.noteNumbers?.length).toBe(1);
    expect(rev.refs.length).toBe(154);

    const prayer = getTopicDetail("prayer")!;
    expect(prayer.notes?.some((n) => /Miscellany of Minor Sub-Topics/.test(n.text))).toBe(true);
  });
});

describe("988/911 crisis safety on Nave's topics and Jump search", () => {
  it("flags /topics/suicide as a crisis topic", () => {
    expect(isCrisisTopicSlug("suicide")).toBe(true);
    expect(getTopicDetail("suicide")!.crisis).toBe(true);
    expect(getTopicDetail("forgiveness")!.crisis).toBeUndefined();
  });

  it("renders the 988/911 crisis card on the /topics/suicide page", async () => {
    const el = await TopicPage({ params: Promise.resolve({ slug: "suicide" }) });
    const html = renderToStaticMarkup(el as React.ReactElement);
    expect(html).toContain('data-testid="topic-crisis"');
    expect(html).toContain('data-testid="ff-crisis-988"');
    expect(html).toContain('data-testid="ff-crisis-911"');
    expect(html.indexOf('data-testid="topic-crisis"')).toBeLessThan(html.indexOf('data-testid="topic-title"'));
  });

  it("Jump search flags crisis queries and leaves ordinary subjects alone", () => {
    for (const q of ["suicide", "kill myself", "I want to end my life", "self harm"]) {
      const res = keywordSearch(q);
      expect(res.crisis).toBe(true);
      expect((res.crisisPassages ?? []).length).toBeGreaterThan(0);
    }
    for (const q of ["forgiveness", "grief", "prayer"]) {
      expect(keywordSearch(q).crisis).toBeUndefined();
    }
  });
});
