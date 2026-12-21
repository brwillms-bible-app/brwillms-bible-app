import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import genesisCards from "@/data/cards/genesis.json";
import genesisIndex from "@/data/books/genesis.json";
import { scenes } from "@/lib/content";
import { OT_REGISTRY } from "@/lib/otRegistry";
import {
  getBookIndex,
  getRawBookIndex,
  sceneNavigation,
  scenesInStoryOrder,
  builtScenesInStoryOrder,
} from "@/lib/books";
import { cardsForBook, collectionCounts, visibleCardsForBook, cardFrontVisual } from "@/lib/cards";
import {
  GENESIS_RANGE,
  V1_CARD_IDS,
  V1_HIDDEN_NAV_SCENE_IDS,
  JOHN_SCENE_IDS,
  V1_SCENE_IDS,
  genesisChaptersInRef,
  isCardInV1Scope,
  isGenesisPassageInV1Scope,
  isPlayableSceneInV1Nav,
  v1HomeScenes,
  v1HomeScenesByBook,
  SCOPE_LABEL,
} from "@/lib/v1Scope";

const root = path.resolve(__dirname, "..");

describe("Emmaus Genesis 1–50 scope (v1 Genesis 1–3 plus 4–10 plus 11–25 plus 26–36 plus 37–39 plus 40–50)", () => {
  it("defines a Genesis 1–50 range and keeps paused cards instead of deleting them", () => {
    expect(GENESIS_RANGE).toEqual({ book: "genesis", chapters: [1, 50] });
    expect(SCOPE_LABEL).toBe("Genesis 1–50");
    expect(V1_CARD_IDS).toHaveLength(93);
    expect(V1_SCENE_IDS).toHaveLength(74);
    expect(V1_SCENE_IDS[0]).toBe("creation-light");
    expect(V1_SCENE_IDS.at(-1)).toBe("meant-for-good");
    expect(V1_SCENE_IDS).toEqual(expect.arrayContaining([
      "noahs-drunkenness", "the-mob-at-lots-door", "lot-in-the-cave", "abimelech-and-abraham",
      "isaac-and-rebekah-at-gerar", "it-was-leah", "dinah-and-shechem", "reuben-and-bilhah",
      "joseph-to-egypt", "judah-and-tamar", "joseph-and-potiphars-wife",
    ]));



    const raw = getRawBookIndex("genesis");
    expect(raw).toBeDefined();
    if (!raw) throw new Error("missing raw genesis");
    expect(raw.scenes).toHaveLength(74);
    expect(raw.scenes.map((s) => s.id)).toEqual(expect.arrayContaining(["tower-of-babel", "abram-called", "jacob-wrestles", "joseph-to-egypt"]));
    expect(cardsForBook("genesis")).toHaveLength(94);
    expect(cardsForBook("genesis").map((c) => c.id)).toEqual(
      expect.arrayContaining(["char-cain", "place-babel", "promise-meant-for-good", "journey-haran-to-canaan"]),
    );
    const later = cardsForBook("genesis").filter((c) => !isCardInV1Scope(c));
    // char-pharaoh joined the visible set when Abram in Egypt was wired (Genesis Definition of Done, 18 Dec 2026).
    expect(later).toHaveLength(1);
    expect(later.map((c) => c.id).sort()).toEqual(["moment-jacob-wrestles"]);
  });

  it("parses Genesis passage labels and includes only chapters 1–50", () => {
    expect(genesisChaptersInRef("Genesis 1:1")).toEqual([1]);
    expect(genesisChaptersInRef("Genesis 1:26-27")).toEqual([1]);
    expect(genesisChaptersInRef("Genesis 2:9, 2:16-17")).toEqual([2]);
    expect(genesisChaptersInRef("Genesis 3")).toEqual([3]);
    expect(genesisChaptersInRef("Genesis 3:23-24")).toEqual([3]);
    expect(genesisChaptersInRef("Genesis 6–9")).toEqual([6, 7, 8, 9]);
    expect(genesisChaptersInRef("Genesis 15 and 17")).toEqual([15, 17]);
    expect(isGenesisPassageInV1Scope("Genesis 1:1-5")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 2:2-3")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 3:15")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 5:29")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 10:32")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 11:1-9")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 12:1-9")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 25:19-34")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 26:1-5")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 36:1-19")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 37:1-36")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 39:1-23")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 40:1")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 50:20")).toBe(true);
    expect(isGenesisPassageInV1Scope("Genesis 51:1")).toBe(false);
    expect(isGenesisPassageInV1Scope("John 1:1-5")).toBe(false);
  });

  it("lists the in-scope cards and hides paused cards from collection totals", () => {
    const visible = visibleCardsForBook("genesis");
    expect(visible.map((c) => c.id).sort()).toEqual([...V1_CARD_IDS].sort());
    expect(new Set(visible.map((c) => c.id)).size).toBe(V1_CARD_IDS.length);
    for (const card of visible) {
      expect(isGenesisPassageInV1Scope(card.passageRef), card.passageRef).toBe(true);
      expect(card.passageRef).toMatch(/^Genesis /);
    }
    const counts = collectionCounts(visible, []);
    expect(counts.total).toBe(V1_CARD_IDS.length);
    expect(counts.earned).toBe(0);
    expect(counts.collectible + counts.comingSoon).toBe(V1_CARD_IDS.length);
  });

  it("scopes the Genesis hub and timeline to Genesis 1–50, creation through Joseph meant for good", () => {
    const book = getBookIndex("genesis");
    expect(book).toBeDefined();
    if (!book) throw new Error("missing scoped genesis");
    const ordered = scenesInStoryOrder(book);
    expect(ordered.map((s) => s.id)).toEqual([...V1_SCENE_IDS]);
    expect(ordered.map((s) => s.order)).toEqual(Array.from({ length: V1_SCENE_IDS.length }, (_, i) => i + 1));
    expect(builtScenesInStoryOrder(book).map((s) => s.id)).toEqual([...V1_SCENE_IDS]);
    expect(book.featuredSceneId).toBe("creation-light");
    expect(book.timelineIds).toEqual(["primeval", "patriarchs", "egypt-sojourn"]);
    expect(book.periods).toHaveLength(3);
    expect(book.periods[0]?.caption).toMatch(/Genesis 1–11/);
    expect(book.overviewRouteIds).toEqual(["ur-to-haran", "haran-to-shechem", "beersheba-to-haran", "haran-to-peniel", "beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen"]);
    expect(book.mapId).toBe("ancient-near-east");
    expect(book.cast.map((p) => p.id)).toEqual(expect.arrayContaining(["abel", "adam", "abram", "hagar", "isaac", "rebekah", "esau", "jacob", "laban", "rachel", "leah", "the_lord"]));
    expect(book.cast.map((p) => p.id)).toEqual(expect.arrayContaining(["joseph", "judah", "tamar", "dinah", "abimelech"]));
    expect(book.discussions.every((d) => !d.sceneId || V1_SCENE_IDS.includes(d.sceneId as (typeof V1_SCENE_IDS)[number]))).toBe(
      true,
    );
  });

  it("hides the old John and Luke placeholder scenes from v1 home and scene-to-scene navigation, and continues past the Table of Nations", () => {
    for (const id of V1_HIDDEN_NAV_SCENE_IDS) {
      expect(isPlayableSceneInV1Nav({ id })).toBe(false);
    }
    const home = v1HomeScenes();
    // Genesis, then John, then any enabled OT registry books (the old word-was-god placeholder stays hidden).
    const later = home
      .map((s) => s.id)
      .filter((id) => !(V1_SCENE_IDS as readonly string[]).includes(id) && !(JOHN_SCENE_IDS as readonly string[]).includes(id));
    expect(home.map((s) => s.id)).toEqual([...V1_SCENE_IDS, ...JOHN_SCENE_IDS, ...later]);
    expect(v1HomeScenesByBook().map((g) => g.book)).toEqual(["Genesis", "John", ...new Set(home.filter((s) => s.book !== "Genesis" && s.book !== "John").map((s) => s.book))]);
    // Genesis, then John, then any enabled OT books (Leviticus in this branch). Hidden John/Luke placeholders stay out.
    const homeIds = home.map((s) => s.id);
    expect(homeIds.slice(0, V1_SCENE_IDS.length + JOHN_SCENE_IDS.length)).toEqual([...V1_SCENE_IDS, ...JOHN_SCENE_IDS]);
    expect(homeIds).toEqual(expect.arrayContaining([...V1_SCENE_IDS, ...JOHN_SCENE_IDS]));
    const books = v1HomeScenesByBook().map((g) => g.book);
    expect(books[0]).toBe("Genesis");
    expect(books).toContain("John");
    expect(books).toContain("Leviticus");
    // Genesis 1–36, then the John 1–6 arc (the old word-was-god placeholder stays hidden).
    // Enabled OT books (one per book branch) follow after Genesis and John.
    const base = [...V1_SCENE_IDS, ...JOHN_SCENE_IDS];
    expect(home.slice(0, base.length).map((s) => s.id)).toEqual(base);
    const otIds = new Set(OT_REGISTRY.flatMap((b) => (b.scenes as { scenes: { id: string }[] }).scenes.map((s) => s.id)));
    // Luke scene pages (John coexist model) also follow Genesis and John.
    for (const s of home) if (s.book === "Luke") otIds.add(s.id);
    expect(home.slice(base.length).every((s) => otIds.has(s.id))).toBe(true);
    expect(v1HomeScenesByBook().map((g) => g.book).slice(0, 2)).toEqual(["Genesis", "John"]);
    expect(scenes.map((s) => s.id)).toEqual(expect.arrayContaining([...V1_HIDDEN_NAV_SCENE_IDS]));

    const people = sceneNavigation("creation-people");
    expect(people.next?.id).toBe("garden-of-eden");
    expect(people.next?.id).not.toBe("abram-called");

    const fall = sceneNavigation("the-fall");
    expect(fall.prev?.id).toBe("garden-of-eden");
    expect(fall.next?.id).toBe("east-of-eden");
    expect(sceneNavigation("east-of-eden").next?.id).toBe("cain-and-abel");
    expect(sceneNavigation("table-of-nations").next?.id).toBe("tower-of-babel");
    expect(sceneNavigation("two-brothers").next?.id).toBe("the-promise-renewed");
    expect(sceneNavigation("esaus-line").next?.id).toBe("joseph-to-egypt");
    expect(sceneNavigation("joseph-and-potiphars-wife").next?.id).toBe("joseph-in-prison");
    expect(sceneNavigation("meant-for-good").next).toBeUndefined();

    const abram = sceneNavigation("abram-called");
    expect(abram.hub?.slug).toBe("genesis");
    // The old hidden-nav scenes stay out of the book lists, but know their own book for the hub and teaching.
    const john = sceneNavigation("word-was-god");
    expect(john.hub?.slug).toBe("john");
    const luke = sceneNavigation("shepherds-angels");
    expect(luke.hub?.slug).toBe("luke");
  });

  it("adds seven new garden and fall cards with film-still art", () => {
    const added = [
      "moment-seventh-day-rest",
      "place-garden-of-eden",
      "moment-two-trees",
      "moment-adam-names-the-animals",
      "moment-the-fruit-is-taken",
      "promise-the-first-promise",
      "moment-east-of-eden",
    ];
    const all = genesisCards.cards as { id: string; title: string; passageRef: string }[];
    for (const id of added) {
      const card = all.find((c) => c.id === id);
      expect(card, id).toBeDefined();
      const visual = cardFrontVisual(cardsForBook("genesis").find((c) => c.id === id)!);
      expect(visual.kind, id).toBe("photo");
      if (visual.kind === "photo") {
        const abs = path.join(root, "public", visual.src.replace(/^\//, ""));
        expect(fs.existsSync(abs), abs).toBe(true);
      }
    }
    expect(all.find((c) => c.id === "moment-seventh-day-rest")?.passageRef).toBe("Genesis 2:2-3");
    expect(all.find((c) => c.id === "place-garden-of-eden")?.passageRef).toBe("Genesis 2:8-14");
    expect(all.find((c) => c.id === "moment-two-trees")?.passageRef).toBe("Genesis 2:9, 2:16-17");
    expect(all.find((c) => c.id === "moment-adam-names-the-animals")?.passageRef).toBe("Genesis 2:19-20");
    expect(all.find((c) => c.id === "moment-the-fruit-is-taken")?.passageRef).toBe("Genesis 3:6");
    expect(all.find((c) => c.id === "promise-the-first-promise")?.passageRef).toBe("Genesis 3:15");
    expect(all.find((c) => c.id === "moment-east-of-eden")?.passageRef).toBe("Genesis 3:23-24");
    expect((genesisIndex.scenes as { id: string }[]).map((s) => s.id)).toEqual(
      expect.arrayContaining(["garden-of-eden", "east-of-eden"]),
    );
  });

  it("the Genesis overview card tile counts only the 21 v1 cards", () => {
    const src = fs.readFileSync(path.join(root, "src/components/book/OverviewExtras.tsx"), "utf8");
    expect(src).toContain("visibleCardsForBook");
    expect(src).not.toMatch(/cardsForBook\(/);
  });
});
