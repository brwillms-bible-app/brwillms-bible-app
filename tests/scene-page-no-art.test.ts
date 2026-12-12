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
import { scenes } from "@/lib/content";
import { findBookScene, listBookSlugs, getRawBookIndex } from "@/lib/books";

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

describe("scene pages render when a scene has no painting of its own", () => {
  it("renders Luke scene pages that have no image and no book-index entry (Mary and Martha, The Prodigal Son)", async () => {
    for (const id of ["luke-mary-and-martha", "luke-the-prodigal-son"]) {
      const html = await renderScene(id);
      const scene = scenes.find((s) => s.id === id)!;
      expect(html, id).toContain(scene.title);
    }
  });

  it("renders every scene whose own image is missing and that has no book-index entry", async () => {
    const indexed = new Set<string>();
    for (const slug of listBookSlugs()) {
      for (const entry of getRawBookIndex(slug)?.scenes ?? []) indexed.add(entry.id);
    }
    const atRisk = scenes.filter((s) => !s.image && !indexed.has(s.id) && !findBookScene(s.id));
    // Guard: the data really does contain such scenes, so this test exercises the crash path.
    expect(atRisk.map((s) => s.id)).toContain("luke-mary-and-martha");
    const failures: string[] = [];
    for (const s of atRisk) {
      try {
        await renderScene(s.id);
      } catch (err) {
        failures.push(`${s.id}: ${(err as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  }, 60000);

  it("renders every Luke and John scene page", async () => {
    const ids = new Set<string>(scenes.filter((s) => s.book === "Luke" || s.book === "John").map((s) => s.id));
    for (const slug of ["luke", "john"]) {
      for (const entry of getRawBookIndex(slug)?.scenes ?? []) ids.add(entry.id);
    }
    const failures: string[] = [];
    for (const id of ids) {
      try {
        await renderScene(id);
      } catch (err) {
        failures.push(`${id}: ${(err as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  }, 60000);
});
