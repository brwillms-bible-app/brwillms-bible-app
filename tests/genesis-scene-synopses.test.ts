import { describe, expect, it, vi } from "vitest";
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

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("Genesis scene synopses (audit finding 20b)", () => {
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

  it("shows the synopsis on Genesis scene pages without empty Why it matters or recap sections", async () => {
    for (const id of ["creation-light", "the-fall", "meant-for-good"]) {
      const html = await renderScene(id);
      const synopsis = sceneTeaching("genesis", id)!.synopsis;
      expect(html, id).toContain('data-testid="scene-synopsis"');
      expect(html, id).toContain(escapeHtml(synopsis));
      expect(html, id).not.toContain('data-testid="scene-why-it-matters"');
      expect(html, id).not.toContain('data-testid="scene-recap"');
    }
  });

  it("still shows Why it matters and the recap on Luke scene pages", async () => {
    const html = await renderScene("luke-nativity");
    expect(html).toContain('data-testid="scene-why-it-matters"');
    expect(html).toContain('data-testid="scene-recap"');
  });
});
