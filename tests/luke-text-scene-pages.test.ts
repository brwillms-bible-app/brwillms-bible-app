import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import lukeBsb from "@/data/bsb-luke.json";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ScenePage from "@/app/scene/[id]/page";
import { getRawBookIndex } from "@/lib/books";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { bsbTextNotesForPassage } from "@/lib/scripture/bsbGenesis";

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

type Chapter = { chapter: number; verses: { verse: number; text: string }[] };
const bsb = new Map<number, Map<number, string>>(
  (lukeBsb as unknown as { chapters: Chapter[] }).chapters.map((c) => [c.chapter, new Map(c.verses.map((v) => [v.verse, v.text]))]),
);

describe("Luke text scene pages (web/text build, decoupled from audio)", () => {
  const entries = getRawBookIndex("luke")!.scenes;

  it("defines 83 scenes that together cover every verse of Luke 1-24 with no gap", () => {
    expect(entries.length).toBe(83);
    const covered = new Set<string>();
    for (const e of entries) {
      const m = e.reference.match(/^Luke (\d+):(\d+)-(\d+)$/)!;
      for (let v = Number(m[2]); v <= Number(m[3]); v += 1) covered.add(`${m[1]}:${v}`);
    }
    for (const [ch, verses] of bsb) for (const v of verses.keys()) expect(covered.has(`${ch}:${v}`), `Luke ${ch}:${v}`).toBe(true);
  });

  it("every one of the 83 pages has synopsis, Why it matters, the 5W/H recap, a Luke back button and the exact BSB verses", async () => {
    const problems: string[] = [];
    for (const e of entries) {
      const t = sceneTeaching("luke", e.id);
      if (!t?.synopsis || !t?.whyItMatters) problems.push(`${e.id}: teaching missing`);
      const html = await renderScene(e.id);
      if (!html.includes("scene-synopsis")) problems.push(`${e.id}: no synopsis`);
      if (!html.includes("scene-why") || !html.includes("Why it matters")) problems.push(`${e.id}: no Why it matters`);
      if (!html.includes("scene-recap")) problems.push(`${e.id}: no recap pills`);
      const back = html.match(/<a[^>]*data-testid="back-button"[^>]*>/);
      if (!back || !back[0].includes('href="/book/luke"')) problems.push(`${e.id}: no Luke back button`);
      const m = e.reference.match(/^Luke (\d+):(\d+)-(\d+)$/)!;
      const want: [number, string][] = [];
      for (let v = Number(m[2]); v <= Number(m[3]); v += 1) {
        const text = bsb.get(Number(m[1]))?.get(v);
        if (text) want.push([v, norm(text)]);
      }
      const got = [...html.matchAll(/<li id="v(\d+)"[^>]*>(.*?)<\/li>/g)]
        .map((x) => [Number(x[1]), norm(decode(x[2].replace(/<span class="sr-only">.*?<\/span>/g, "").replace(/<sup>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "")))] as [number, string])
        .filter((x) => x[1]);
      if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${e.id}: BSB text differs`);
    }
    expect(problems).toEqual([]);
  }, 120000);

  it("flags the two verses the BSB leaves blank (Luke 17:36, 23:17) with a translation note and never fills them in", () => {
    expect(bsbTextNotesForPassage("Luke 17:20-37").map((n) => n.text).join(" ")).toContain("Luke 17:36");
    expect(bsbTextNotesForPassage("Luke 23:1-25").map((n) => n.text).join(" ")).toContain("Luke 23:17");
    expect(bsb.get(17)!.get(36)).toBe("");
    expect(bsb.get(23)!.get(17)).toBe("");
  });
});
