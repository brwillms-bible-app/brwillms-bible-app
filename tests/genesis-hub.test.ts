import { describe, expect, it } from "vitest";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import fs from "node:fs";
import path from "node:path";
import { scenes } from "@/lib/content";
import {
  builtScenesInStoryOrder,
  getBookIndex,
  getRawBookIndex,
  sceneNavigation,
  scenesInStoryOrder,
} from "@/lib/books";
import { timelinePeriods } from "@/lib/books";

const root = path.resolve(__dirname, "..");

describe("Genesis story order and data integrity", () => {
  const book = getBookIndex("genesis");

  it("shows Genesis 1–50 in the hub, including Joseph meant for good", () => {
    const raw = getRawBookIndex("genesis");
    expect(raw).toBeDefined();
    if (!raw) throw new Error("missing raw genesis index");
    const rawOrdered = scenesInStoryOrder(raw);
    expect(rawOrdered).toHaveLength(V1_SCENE_IDS.length);
    expect(rawOrdered.map((s) => s.order)).toEqual(Array.from({ length: V1_SCENE_IDS.length }, (_, i) => i + 1));
    expect(rawOrdered.map((s) => s.id)).toEqual([...V1_SCENE_IDS]);
    expect(new Set(rawOrdered.map((s) => s.id)).size).toBe(V1_SCENE_IDS.length);

    expect(book).toBeDefined();
    if (!book) throw new Error("missing genesis index");
    const ordered = scenesInStoryOrder(book);
    expect(ordered).toHaveLength(V1_SCENE_IDS.length);
    expect(ordered.map((s) => s.order)).toEqual(Array.from({ length: V1_SCENE_IDS.length }, (_, i) => i + 1));
    expect(ordered[0].id).toBe("creation-light");
    expect(ordered[ordered.findIndex((s) => s.id === "table-of-nations")].id).toBe("table-of-nations");
    expect(ordered.map((s) => s.id)).toContain("jacob-wrestles");
    expect(ordered.map((s) => s.id)).toContain("joseph-to-egypt");
    expect(ordered.map((s) => s.id)).toContain("meant-for-good");
    expect(ordered.map((s) => s.id)).toEqual([...V1_SCENE_IDS]);
  });

  it("keeps built titles and passages in sync with scenes.json, and coming-soon ids out of it", () => {
    const raw = getRawBookIndex("genesis");
    if (!raw) throw new Error("missing raw genesis index");
    const sceneById = new Map(scenes.map((s) => [s.id, s]));
    for (const entry of raw.scenes) {
      const existing = sceneById.get(entry.id);
      if (entry.status === "built") {
        expect(existing, entry.id).toBeDefined();
        expect(entry.title).toBe(existing!.title);
        expect(entry.reference).toBe(existing!.passage);
        if (existing!.mapRoute) expect(entry.mapRouteId).toBe(existing!.mapRoute);
      } else {
        expect(entry.status).toBe("coming-soon");
        expect(existing, entry.id).toBeUndefined();
        expect(entry.reference.length).toBeGreaterThan(0);
      }
      expect(["built", "coming-soon"]).toContain(entry.status);
      expect(timelinePeriods.some((p) => p.id === entry.timelineId), entry.timelineId).toBe(true);
      expect(raw.timelineIds).toContain(entry.timelineId);
    }
    const comingRaw = raw.scenes.filter((s) => s.status === "coming-soon");
    expect(comingRaw).toHaveLength(0);
    if (!book) throw new Error("missing genesis index");
    // Every in-scope scene (Genesis 1–50) is built.
    const coming = book.scenes.filter((s) => s.status === "coming-soon");
    expect(coming).toHaveLength(0);
  });

  it("walks prev/next only among built v1 Genesis scenes, skipping coming-soon and other books", () => {
    if (!book) throw new Error("missing genesis index");
    const built = builtScenesInStoryOrder(book);
    expect(built).toHaveLength(V1_SCENE_IDS.length);
    expect(built[0].id).toBe("creation-light");
    expect(built[V1_SCENE_IDS.indexOf("table-of-nations")].id).toBe("table-of-nations");
    expect(built[V1_SCENE_IDS.indexOf("two-brothers")].id).toBe("two-brothers");
    expect(built[V1_SCENE_IDS.indexOf("esaus-line")].id).toBe("esaus-line");
    expect(built[V1_SCENE_IDS.length - 1].id).toBe("meant-for-good");

    const first = sceneNavigation("creation-light");
    expect(first.hub).toEqual({ slug: "genesis", name: "Genesis" });
    expect(first.prev).toBeUndefined();
    expect(first.next?.id).toBe("creation-sky-sea-land");

    const people = sceneNavigation("creation-people");
    expect(people.prev?.id).toBe("creation-sun-stars-animals");
    expect(people.next?.id).toBe("garden-of-eden");
    expect(people.next?.id).not.toBe("abram-called");
    expect(people.next?.id).not.toBe("word-was-god");

    const east = sceneNavigation("east-of-eden");
    expect(east.prev?.id).toBe("the-fall");
    expect(east.next?.id).toBe("cain-and-abel");
    expect(sceneNavigation("table-of-nations").next?.id).toBe("tower-of-babel");
    expect(sceneNavigation("two-brothers").next?.id).toBe("the-promise-renewed");
    expect(sceneNavigation("esaus-line").next?.id).toBe("joseph-to-egypt");
    expect(sceneNavigation("joseph-and-potiphars-wife").next?.id).toBe("joseph-in-prison");
    expect(sceneNavigation("meant-for-good").next).toBeUndefined();

    const abram = sceneNavigation("abram-called");
    expect(abram.hub?.slug).toBe("genesis");
    expect(abram.prev?.id).toBe("ur-to-haran");
    expect(abram.next?.id).toBe("abram-in-egypt");

    const fall = sceneNavigation("the-fall");
    expect(fall.hub?.slug).toBe("genesis");
    expect(fall.prev?.id).toBe("garden-of-eden");
    expect(fall.next?.id).toBe("east-of-eden");

    // John and Luke stay on the global list and must not use Genesis story order.
    // The old hidden-nav scenes stay out of the book lists, but know their own book for the hub and teaching.
    const john = sceneNavigation("word-was-god");
    expect(john.hub?.slug).toBe("john");
    const luke = sceneNavigation("shepherds-angels");
    expect(luke.hub?.slug).toBe("luke");
  });

  it("has a cast roster filterable by scene, reusing voice ids where they match", () => {
    const raw = getRawBookIndex("genesis");
    if (!raw) throw new Error("missing raw genesis index");
    const ids = raw.cast.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["the_lord", "abram", "pharaoh"]));
    expect(new Set(ids).size).toBe(ids.length);
    for (const person of raw.cast) {
      expect(person.name).toBeTruthy();
      expect(person.role).toBeTruthy();
      expect(person.firstAppearance).toBeTruthy();
      for (const sceneId of person.sceneIds) {
        expect(raw.scenes.some((s) => s.id === sceneId), `${person.id} -> ${sceneId}`).toBe(true);
      }
    }
    const pharaoh = raw.cast.find((p) => p.id === "pharaoh");
    // Abram in Egypt (Genesis 12:10-20) is built, so Abram's Pharaoh is listed there (Genesis Definition of Done, 18 Dec 2026).
    expect(pharaoh?.sceneIds).toEqual(["abram-in-egypt"]);
    expect(pharaoh?.firstAppearance).toMatch(/12:15/);
    const lordOnAbram = raw.cast.find((p) => p.id === "the_lord");
    expect(lordOnAbram?.sceneIds).toContain("abram-called");
    const inAbram = raw.cast.filter((p) => p.sceneIds.includes("abram-called")).map((p) => p.id);
    expect(inAbram).toEqual(expect.arrayContaining(["the_lord", "abram", "sarai", "lot"]));
    expect(inAbram).not.toContain("pharaoh");

    if (!book) throw new Error("missing genesis index");
    expect(book.cast.map((p) => p.id)).toEqual(expect.arrayContaining(["abel", "adam", "abram", "hagar", "isaac", "the_lord"]));
    expect(book.cast.map((p) => p.id)).toContain("jacob");
    expect(book.cast.map((p) => p.id)).toContain("joseph");
    expect(book.cast.find((p) => p.id === "the_lord")?.sceneIds).toContain("abram-called");
  });

  it("marks discussion prompts as draft and points at real scene ids", () => {
    if (!book) throw new Error("missing genesis index");
    expect(book.discussions.length).toBeGreaterThan(0);
    expect(book.discussions.every((p) => p.draft === true)).toBe(true);
    for (const prompt of book.discussions) {
      expect(prompt.prompt.length).toBeGreaterThan(20);
      if (prompt.sceneId) expect(book.scenes.some((s) => s.id === prompt.sceneId)).toBe(true);
    }
  });
});

describe("Genesis hub wiring", () => {
  const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

  it("exposes /book/[slug], links the hub from home and the intro card, and uses story-order scene nav", () => {
    const page = src("src/app/book/[slug]/page.tsx");
    const home = src("src/app/page.tsx");
    const intro = src("src/components/BookIntroCard.tsx");
    const scene = src("src/app/scene/[id]/page.tsx");
    const map = src("src/components/book/JourneyOverviewMap.tsx");
    const hubClient = src("src/components/book/BookHubClient.tsx");
    expect(page).toMatch(/getBookIndex\(slug\)/);
    expect(hubClient).toContain("ContinueCard");
    expect(page).toContain("BookHubClient");
    expect(page).not.toContain("GenesisCarousel");
    expect(src("src/app/page.tsx") + src("src/components/HomeStoryFocus.tsx")).not.toContain("GenesisCarousel");
    // Dec 19 2026: the Home scene wall is gone; book hubs are linked from the OT/NT at-a-glance lists.
    expect(home).not.toContain('id="home-scenes"');
    expect(home).not.toMatch(/See all of \{book\}/);
    expect(src("src/lib/homeBookLink.ts")).toContain("`/book/${slug}`");
    expect(intro).toMatch(/>\s*\{name\}\s*</);
    expect(intro).not.toMatch(/See all of \{name\}/);
    expect(scene).toMatch(/<BackButton href=\{hubHref\} label=\{nav\.hub\.name\} \/>/);
    expect(scene).not.toMatch(/Back to \{nav\.hub\.name\}/);
    expect(scene).toMatch(/sceneNavigation/);
    expect(scene).toMatch(/Home/);
    expect(map).toMatch(/ssr:\s*false/);
    // Trail markers / soft-gate are deferred and must not ship in this build.
    expect(page + home + scene).not.toMatch(/soft-gate|Start the trail|localStorage|pba\.progress/);
  });

  it("does not claim in rendered UI that Play taps spend credits", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) walk(full);
        else if (/\.(tsx|jsx|html)$/.test(name)) files.push(full);
      }
    };
    walk(path.join(root, "src"));
    const hits: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      // Ignore comments; look at likely rendered string literals / JSX text.
      const withoutComments = text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");
      if (/(uses|spend|spends|using)\s+credits/i.test(withoutComments) || /each\s+Play\s+tap/i.test(withoutComments)) {
        hits.push(path.relative(root, file));
      }
    }
    expect(hits).toEqual([]);
    expect(src("src/app/page.tsx")).not.toMatch(/streamed live/i);
    // Dec 4: the stale "Playback starts when you tap Listen" note was removed (Barry).
    expect(src("src/components/ScenePlayer.tsx")).not.toMatch(/Playback starts when you tap Listen/);
  });
});

describe("cross-reference affordance", () => {
  it("renders the Genesis hub cast as flippable trading cards without a scene dropdown", () => {
    const src = fs.readFileSync(path.join(root, "src/components/book/CastList.tsx"), "utf8");
    const xref = fs.readFileSync(path.join(root, "src/components/book/XrefDisclosure.tsx"), "utf8");
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(src).toContain("TradingCard");
    expect(src).not.toContain("cast-scene-filter");
    expect(src).not.toContain("Filter by scene");
    expect(src).not.toMatch(/First seen in/);
    expect(src).not.toMatch(/<details className="cast-item">/);
    expect(src).not.toMatch(/<select/);
    expect(xref).toContain("aria-expanded");
    expect(xref).toContain("xref-chevron");
    expect(css).toContain(".trade-card");
    expect(css).toContain("prefers-reduced-motion");
  });
});
