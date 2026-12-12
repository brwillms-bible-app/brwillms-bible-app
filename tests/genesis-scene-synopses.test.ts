import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The scene page is a server component; stub the Next.js runtime pieces it imports.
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
import lukeTeaching from "@/data/scene-teaching/luke.json";
import johnTeaching from "@/data/scene-teaching/john.json";

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("Genesis scene teaching (audit finding 20b)", () => {
  const genesisScenes = getRawBookIndex("genesis")!.scenes ?? [];
  const reference = ["luke", "john"].flatMap((slug) =>
    (getRawBookIndex(slug)!.scenes ?? []).map((e) => sceneTeaching(slug, e.id)?.synopsis.length ?? 0),
  ).filter((n) => n > 0);
  const min = Math.min(...reference);
  const max = Math.max(...reference);

  it("covers all 74 Genesis scenes", () => {
    expect(genesisScenes.length).toBe(74);
  });

  it("every Genesis scene has a non-empty synopsis within the length range of the Luke and John synopses", () => {
    const problems: string[] = [];
    for (const scene of genesisScenes) {
      const synopsis = sceneTeaching("genesis", scene.id)?.synopsis ?? "";
      if (!synopsis.trim()) problems.push(`${scene.id}: missing synopsis`);
      else if (synopsis.length < min || synopsis.length > max)
        problems.push(`${scene.id}: ${synopsis.length} chars, outside ${min}-${max}`);
    }
    expect(problems).toEqual([]);
  });

  it("Genesis synopses are at most three sentences, like the Luke and John ones", () => {
    for (const scene of genesisScenes) {
      const synopsis = sceneTeaching("genesis", scene.id)?.synopsis ?? "";
      const sentences = synopsis.match(/[.!?](?:"|\u201d)?(?:\s|$)/g)?.length ?? 0;
      expect(sentences, scene.id).toBeLessThanOrEqual(3);
    }
  });

  it("every Genesis scene has all the teaching fields, within the Luke and John length ranges", () => {
    const textFields = ["whyItMatters", "when", "what", "why", "how"] as const;
    const range = Object.fromEntries(
      textFields.map((field) => {
        const lengths = [lukeTeaching, johnTeaching]
          .flatMap((book) => Object.values(book.scenes as Record<string, Record<string, unknown>>))
          .map((entry) => String(entry[field] ?? "").length)
          .filter((n) => n > 0);
        return [field, [Math.min(...lengths), Math.max(...lengths)]];
      }),
    ) as Record<(typeof textFields)[number], [number, number]>;
    const problems: string[] = [];
    for (const scene of genesisScenes) {
      const t = sceneTeaching("genesis", scene.id);
      if (!t) {
        problems.push(`${scene.id}: no teaching`);
        continue;
      }
      for (const field of textFields) {
        const value = t[field] ?? "";
        const [lo, hi] = range[field];
        if (!value.trim()) problems.push(`${scene.id}: empty ${field}`);
        else if (value.length < lo || value.length > hi) problems.push(`${scene.id}: ${field} ${value.length} chars, outside ${lo}-${hi}`);
      }
      if (t.who.length < 1 || t.who.length > 7 || t.who.some((n) => !n.trim())) problems.push(`${scene.id}: who needs 1-7 names`);
      if (t.where.length < 1 || t.where.length > 3 || t.where.some((n) => !n.trim())) problems.push(`${scene.id}: where needs 1-3 places`);
      if (!Array.isArray(t.places)) problems.push(`${scene.id}: places missing`);
    }
    expect(problems).toEqual([]);
  });

  it("every double-quoted phrase in the Genesis teaching is word for word from the BSB", () => {
    const norm = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
    const corpus = norm(
      readFileSync(join(process.cwd(), "data/bsb-official.txt"), "utf8")
        .split("\n")
        .map((line) => line.split("\t")[1] ?? "")
        .join(" "),
    );
    const problems: string[] = [];
    for (const scene of genesisScenes) {
      const t = sceneTeaching("genesis", scene.id)!;
      for (const text of [t.synopsis, t.whyItMatters, t.when, t.what, t.why, t.how]) {
        for (const m of norm(text).matchAll(/"([^"]{4,})"/g)) {
          if (!corpus.includes(m[1].replace(/[.,!?;:]+$/, "").trim())) problems.push(`${scene.id}: ${m[1]}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("shows the synopsis, Why it matters, and the recap on Genesis scene pages", async () => {
    for (const id of ["creation-light", "the-fall", "meant-for-good"]) {
      const html = await renderScene(id);
      const t = sceneTeaching("genesis", id)!;
      expect(html, id).toContain('data-testid="scene-synopsis"');
      expect(html, id).toContain(escapeHtml(t.synopsis));
      expect(html, id).toContain('data-testid="scene-why-it-matters"');
      expect(html, id).toContain(escapeHtml(t.whyItMatters));
      expect(html, id).toContain('data-testid="scene-recap"');
      expect(html, id).toContain(escapeHtml(t.what));
    }
  });

  it("still shows Why it matters and the recap on Luke scene pages", async () => {
    const html = await renderScene("luke-nativity");
    expect(html).toContain('data-testid="scene-why-it-matters"');
    expect(html).toContain('data-testid="scene-recap"');
  });
});
