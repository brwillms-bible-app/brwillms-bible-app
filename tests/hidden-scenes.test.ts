import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ScenePage from "@/app/scene/[id]/page";
import { scenes, getScene } from "@/lib/content";
import { getBookIndex, getRawBookIndex, listBookSlugs, sceneNavigation, scenesInStoryOrder } from "@/lib/books";
import { HIDDEN_SCENE_IDS, isHiddenSceneId } from "@/lib/hiddenScenes";
import { v1HomeScenes, v1HomeScenesByBook, V1_HIDDEN_NAV_SCENE_IDS } from "@/lib/v1Scope";
import { READING_PLANS, resolveDayHref, resolveReadingHref } from "@/lib/readingPlans";
import { scenesForChapter, chapterHrefForScene, chapterResumeHref, launchSceneTable } from "@/lib/resumeChapter";
import { resumeTargetHref } from "@/lib/continueProgress";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { bookTimeline } from "@/lib/bookTimeline";
import { personProfile } from "@/lib/personProfile";
import { allCollectionCards, scenesForBook, unlockTarget } from "@/lib/cards";
import { albumGenealogyScenes, albumPortraitCards } from "@/lib/albumMedia";
import { scenesForPlaceName } from "@/lib/placeScenes";
import { bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { MyReflections } from "@/components/collection/MyReflections";

const HIDDEN = [...HIDDEN_SCENE_IDS];
const sceneIdsIn = (html: string) => [...html.matchAll(/href="\/scene\/([A-Za-z0-9-]+)/g)].map((m) => m[1]);
const expectNoHidden = (ids: (string | undefined | null)[], where: string) => {
  const bad = ids.filter((id) => isHiddenSceneId(id));
  expect(bad, `${where} lists hidden scene(s): ${bad.join(", ")}`).toEqual([]);
};

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

describe("hidden duplicate scenes: one central list", () => {
  it("names shepherds-angels and word-was-god, and the old v1 constant is the same list", () => {
    expect([...HIDDEN_SCENE_IDS].sort()).toEqual(["shepherds-angels", "word-was-god"]);
    expect(V1_HIDDEN_NAV_SCENE_IDS).toBe(HIDDEN_SCENE_IDS);
  });
});

describe("hidden duplicate scenes appear in no menu or navigation list", () => {
  it("book menus and scene lists (raw and scoped book indexes, story order)", () => {
    for (const slug of listBookSlugs()) {
      expectNoHidden((getRawBookIndex(slug)?.scenes ?? []).map((s) => s.id), `raw ${slug}`);
      const scoped = getBookIndex(slug);
      expectNoHidden((scoped?.scenes ?? []).map((s) => s.id), `scoped ${slug}`);
      if (scoped) expectNoHidden(scenesInStoryOrder(scoped).map((s) => s.id), `story order ${slug}`);
      expectNoHidden((scoped?.discussions ?? []).map((d) => d.sceneId), `discussions ${slug}`);
      expectNoHidden((scoped?.cast ?? []).flatMap((p) => p.sceneIds), `cast ${slug}`);
    }
  });

  it("Home shelves and scene cards", () => {
    expectNoHidden(v1HomeScenes().map((s) => s.id), "home scenes");
    expectNoHidden(v1HomeScenesByBook().flatMap((g) => g.scenes.map((s) => s.id)), "home shelves");
  });

  it("reading-plan order and plan links", () => {
    for (const plan of READING_PLANS) {
      for (const day of plan.days) {
        expectNoHidden(day.passages.map((p) => p.sceneId), `plan ${plan.id} day ${day.day}`);
        expectNoHidden(day.passages.map((p) => resolveReadingHref(p).sceneId), `plan ${plan.id} day ${day.day} link`);
        expectNoHidden([resolveDayHref(day.passages).sceneId], `plan ${plan.id} day ${day.day} day link`);
      }
    }
    // Even a plan day that named a hidden scene would not open it.
    for (const [sceneId, book, chapter] of [["shepherds-angels", "Luke", 2], ["word-was-god", "John", 1]] as const) {
      const href = resolveReadingHref({ book, chapter, sceneId, label: `${book} ${chapter}` } as never);
      expect(isHiddenSceneId(href.sceneId)).toBe(false);
      expect(href.href.startsWith(`/scene/${sceneId}`)).toBe(false);
    }
  });

  it("landing shelves, chapter listings and the chapter reader's scene chip", () => {
    for (const slug of listBookSlugs()) {
      const book = getRawBookIndex(slug);
      if (!book) continue;
      const last = bundledBookBySlug(slug)?.lastChapter ?? 60;
      for (let chapter = 1; chapter <= last; chapter += 1) {
        expectNoHidden(scenesForChapter(slug, chapter).map((s) => s.id), `${slug} ${chapter} chip`);
      }
    }
  });

  it("My Album and collection listings (unlock links, portraits, genealogy)", () => {
    for (const card of allCollectionCards()) {
      const target = unlockTarget(card);
      if (target.kind === "route") expectNoHidden([/^\/scene\/([A-Za-z0-9-]+)/.exec(target.href)?.[1]], `card ${card.id}`);
    }
    for (const slug of ["all", ...listBookSlugs()]) expectNoHidden(scenesForBook(slug).map((s) => s.id), `album scenes ${slug}`);
    expectNoHidden(albumGenealogyScenes().map((s) => s.id), "album genealogy");
    expectNoHidden(albumPortraitCards().map((c) => (c as { unlockSceneId?: string }).unlockSceneId), "album portraits");
  });

  it("album reflections list no link to a hidden scene", () => {
    const items = [
      { sceneId: "shepherds-angels", text: "a", updatedAt: 3 },
      { sceneId: "word-was-god", text: "b", updatedAt: 2 },
      { sceneId: "luke-nativity", text: "c", updatedAt: 1 },
    ];
    const html = renderToStaticMarkup(createElement(MyReflections, { items: items as never }));
    expect(sceneIdsIn(html)).toContain("luke-nativity");
    expectNoHidden(sceneIdsIn(html), "album reflections");
    const onlyHidden = renderToStaticMarkup(createElement(MyReflections, { items: items.slice(0, 2) as never }));
    expect(onlyHidden).toBe("");
  });

  it("the timeline (whole Bible and each book)", () => {
    expectNoHidden(bibleTimeline().flatMap((era) => era.books.flatMap((b) => b.scenes.map((s) => s.id))), "Bible timeline");
    for (const slug of listBookSlugs()) {
      const tl = bookTimeline(slug);
      if (tl) expectNoHidden(JSON.stringify(tl).match(/"(?:sceneId|id)":"([^"]+)"/g)?.map((m) => m.split(':"')[1].replace(/"$/, "")) ?? [], `book timeline ${slug}`);
    }
  });

  it("person-page scene lists", () => {
    for (const slug of listBookSlugs()) {
      for (const person of getRawBookIndex(slug)?.cast ?? []) {
        const profile = personProfile(slug, person.id);
        expectNoHidden((profile?.scenes ?? []).map((s) => s.id), `person ${slug}/${person.id}`);
        expectNoHidden([profile?.cardScene?.id], `person card scene ${slug}/${person.id}`);
      }
    }
  });

  it("map pin scene lists", () => {
    for (const slug of listBookSlugs()) {
      for (const name of ["Bethlehem", "Jerusalem", "Galilee", "Nazareth"]) {
        expectNoHidden(scenesForPlaceName(name, slug).map((s) => s.id), `map ${slug} ${name}`);
      }
    }
  });

  it("no other scene's Previous or Next points to a hidden scene", () => {
    const ids = new Set<string>(scenes.map((s) => s.id));
    for (const slug of listBookSlugs()) for (const e of getRawBookIndex(slug)?.scenes ?? []) ids.add(e.id);
    for (const id of ids) {
      if (isHiddenSceneId(id)) continue;
      const nav = sceneNavigation(id);
      expectNoHidden([nav.prev?.id, nav.next?.id], `Previous/Next of ${id}`);
    }
  });

  it("resume and Continue never open a hidden scene page", () => {
    expect(chapterHrefForScene("shepherds-angels")).toBe("/book/luke/2#v8");
    expect(chapterHrefForScene("word-was-god")).toBe("/book/john/1#v1");
    expect(chapterResumeHref("/scene/shepherds-angels")).toBe("/book/luke/2#v8");
    expect(resumeTargetHref("word-was-god", null, "/scene/word-was-god")).toBe("/book/john/1#v1");
    const table = launchSceneTable();
    for (const id of HIDDEN) expect(table[id], `launch table ${id}`).toBeDefined();
  });
});

describe("hidden duplicate scene pages still load by direct URL", () => {
  it("the scene route resolves both, keeps their content, and keeps in-book Previous/Next", async () => {
    for (const id of HIDDEN) expect(getScene(id), id).toBeDefined();

    const shepherds = await renderScene("shepherds-angels");
    expect(shepherds).toContain("Shepherds and Angels");
    expect(shepherds).toContain('data-testid="scene-synopsis"');
    expect(sceneIdsIn(shepherds)).toContain("luke-nativity");

    const word = await renderScene("word-was-god");
    expect(word).toContain("The Word and the Light");
    expect(sceneIdsIn(word)).toContain("the-word-became-flesh");
  });
});
