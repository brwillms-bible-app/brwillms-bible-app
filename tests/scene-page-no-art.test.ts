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
  it("renders Luke scene pages that were the 500 cases (Mary and Martha, The Prodigal Son), with and without a painting", async () => {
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
    // Luke scenes are indexed again, but the art fallback must still hold: render every scene with no painting.
    const atRisk = scenes.filter((s) => !s.image);
    // Every Luke scene now has a painting, so also exercise the placeholder path by clearing the image on a few
    // scenes for the duration of the render (the page must never crash on a missing painting).
    const forced = ["luke-theophilus", "luke-the-sower", "luke-lament-over-jerusalem"]
      .map((id) => scenes.find((s) => s.id === id)!)
      .filter(Boolean);
    expect(forced.length).toBe(3);
    const saved = forced.map((s) => s.image);
    const failures: string[] = [];
    forced.forEach((s) => { (s as { image?: string }).image = ""; });
    try {
      for (const s of forced) atRisk.push(s);
      for (const s of atRisk) {
        try {
          await renderScene(s.id);
        } catch (err) {
          failures.push(`${s.id}: ${(err as Error).message}`);
        }
      }
    } finally {
      forced.forEach((s, i) => { (s as { image?: string }).image = saved[i]; });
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

  it("every Luke scene page (all 83 listed scenes plus Shepherds and Angels) has a back button that says Luke and goes to /book/luke", async () => {
    const ids = new Set<string>((getRawBookIndex("luke")?.scenes ?? []).map((e) => e.id));
    for (const s of scenes) if (s.book === "Luke") ids.add(s.id);
    expect(ids.size).toBe(84);
    const bad: string[] = [];
    for (const id of ids) {
      const html = await renderScene(id);
      const m = html.match(/<a[^>]*data-testid="back-button"[^>]*>/);
      if (!m || !m[0].includes('href="/book/luke"') || !m[0].includes('aria-label="Back to Luke"')) bad.push(id);
    }
    expect(bad).toEqual([]);
  }, 60000);

  it("Luke's book list holds 83 scenes and every one of them has a scenes.json record for its page", () => {
    const list = getRawBookIndex("luke")!.scenes;
    expect(list.length).toBe(83);
    for (const e of list) expect(scenes.some((s) => s.id === e.id), e.id).toBe(true);
  });
});
