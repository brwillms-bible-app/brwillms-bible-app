import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  DEMO_UNLOCK_SOME_SCENE_IDS,
  cardFrontVisual,
  cardState,
  cardsForBook,
  cardsForScene,
  cardsUnlockingOnScene,
  cardsUnlockedByCompletingScene,
  characterCards,
  cardsForCollectionFilter,
  collectionCounts,
  completeScene,
  getCollectionCard,
  resolveCardId,
  typeLabel,
  isCardUnlockable,
  isCardUnlocked,
  visibleCardsForBook,
} from "@/lib/cards";
import { mergeCompletedSceneIds, parseProgress, sceneIdsForCards } from "@/lib/collectionProgress";
import { DEMO_REVEAL_DEFAULT_CARD_ID, cardsForUnlockRevealDemo } from "@/lib/unlockReveal";

const root = path.resolve(__dirname, "..");
const bookId = "genesis";

describe("Genesis collection cards", () => {
  const cards = cardsForBook(bookId);

  it("has unique ids and covers each Genesis scene plus major characters", () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    const scenes = [
      "creation-light",
      "creation-sky-sea-land",
      "creation-sun-stars-animals",
      "creation-people",
      "garden-of-eden",
      "the-fall",
      "east-of-eden",
      "the-flood",
      "tower-of-babel",
      "abram-called",
      "covenant-promise",
      "binding-of-isaac",
      "jacob-wrestles",
      "joseph-to-egypt",
    ];
    for (const id of scenes) {
      const forScene = cardsForScene(id, bookId);
      expect(forScene.length, id).toBeGreaterThanOrEqual(1);
      const story = forScene.filter((c) => c.type !== "character");
      expect(story.length, id).toBeGreaterThanOrEqual(1);
    }
    const characterIds = characterCards(bookId).map((c) => c.characterId);
    for (const id of [
      "the_lord",
      "adam",
      "eve",
      "satan",
      "noah",
      "abram",
      "sarai",
      "lot",
      "isaac",
      "jacob",
      "joseph",
    ]) {
      expect(characterIds).toContain(id);
    }
  });


  it("adds a journey type and reclassifies travel and creation cards", () => {
    expect(typeLabel("journey")).toBe("Journey");
    const haran = cards.find((c) => c.id === "journey-haran-to-canaan");
    expect(haran?.type).toBe("journey");
    expect(haran?.title).toBe("Haran to Canaan");
    expect(haran?.sceneId).toBe("abram-called");
    expect(cards.find((c) => c.id === "place-haran-to-canaan")).toBeUndefined();
    expect(resolveCardId("place-haran-to-canaan")).toBe("journey-haran-to-canaan");
    expect(getCollectionCard("place-haran-to-canaan")?.id).toBe("journey-haran-to-canaan");
    const joseph = cards.find((c) => c.id === "moment-joseph-to-egypt");
    expect(joseph?.type).toBe("journey");
    expect(joseph?.title).toBe("Joseph Goes to Egypt");
    const sky = cards.find((c) => c.id === "place-sky-sea-land");
    expect(sky?.type).toBe("moment");
    expect(sky?.title).toBe("Sky, Sea, and Land");
    const babel = cards.find((c) => c.id === "place-babel");
    expect(babel?.type).toBe("place");
    expect(new Set(cards.map((c) => c.type))).toEqual(
      new Set(["character", "place", "moment", "promise", "journey"]),
    );
  });

  it("uses BSB verse labels only and does not embed long Scripture quotations", () => {
    for (const card of cards) {
      expect(card.passageRef).toMatch(/^Genesis /);
      expect(card.blurb.length).toBeGreaterThan(20);
      expect(card.blurb).not.toMatch(/English Standard Version/);
    }
  });

  it("unlocks cards only after a built scene is completed", () => {
    const first = cardsUnlockingOnScene("creation-light", bookId);
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((c) => isCardUnlockable(c))).toBe(true);
    expect(first.every((c) => !isCardUnlocked(c, []))).toBe(true);
    const after = completeScene([], "creation-light", "genesis");
    expect(after.completedSceneIds).toEqual(["creation-light"]);
    expect(after.newlyUnlocked.map((c) => c.id).sort()).toEqual(first.map((c) => c.id).sort());
    expect(after.newlyUnlocked.every((c) => isCardUnlocked(c, after.completedSceneIds))).toBe(true);

    const again = completeScene(after.completedSceneIds, "creation-light", "genesis");
    expect(again.newlyUnlocked).toEqual([]);
  });

  it("unlocks Abram's Pharaoh with the built Abram in Egypt scene, and keeps the duplicate Jacob Wrestles card paused", () => {
    // Genesis Definition of Done (18 Dec 2026): Abram in Egypt (12:10-20) is built, so Pharaoh's card is wired to it.
    const later = cardsForBook(bookId).filter((c) => c.id === "char-pharaoh");
    expect(later.length).toBe(1);
    expect(later.every((c) => isCardUnlockable(c))).toBe(true);
    const after = completeScene([], "abram-in-egypt", "genesis");
    expect(after.newlyUnlocked.map((c) => c.id)).toContain("char-pharaoh");
    expect(later.every((c) => isCardUnlocked(c, ["abram-in-egypt"]))).toBe(true);
    const duplicate = cardsForBook(bookId).find((c) => c.id === "moment-jacob-wrestles")!;
    expect(isCardUnlockable(duplicate)).toBe(false);
    // Promise cards unlock from the book's first scene (5 Dec 2026), not the later story scene.
    const promise = cardsForBook(bookId).find((c) => c.id === "promise-meant-for-good")!;
    expect(isCardUnlockable(promise)).toBe(true);
    const egypt = completeScene([], "joseph-to-egypt", "genesis");
    expect(egypt.newlyUnlocked.map((c) => c.id)).not.toContain("promise-meant-for-good");
    const good = completeScene([], "meant-for-good", "genesis");
    expect(good.newlyUnlocked.map((c) => c.id)).not.toContain("promise-meant-for-good");
    const firstScene = completeScene([], "creation-light", "genesis");
    expect(firstScene.newlyUnlocked.map((c) => c.id)).toContain("promise-meant-for-good");
  });

  it("unlocks Simon Peter and Nathanael in the demo mixed state", () => {
    const ids = [...DEMO_UNLOCK_SOME_SCENE_IDS];
    expect(ids).toContain("come-and-see");
    const peter = cardsForBook("john").find((c) => c.id === "char-peter");
    const nathanael = cardsForBook("john").find((c) => c.id === "char-nathanael");
    expect(peter).toBeTruthy();
    expect(nathanael).toBeTruthy();
    expect(isCardUnlocked(peter!, ids)).toBe(true);
    expect(isCardUnlocked(nathanael!, ids)).toBe(true);
  });

  it("leaves later built-scene cards locked in the demo mixed state", () => {
    const ids = [...DEMO_UNLOCK_SOME_SCENE_IDS];
    expect(ids).not.toContain("abram-called");
    expect(cardsUnlockedByCompletingScene("creation-people", ids, "genesis").length).toBeGreaterThan(0);
    expect(isCardUnlocked(characterCards(bookId).find((c) => c.characterId === "adam")!, ids)).toBe(false);
    expect(isCardUnlocked(characterCards(bookId).find((c) => c.characterId === "the_lord")!, ids)).toBe(true);
    expect(isCardUnlocked(characterCards(bookId).find((c) => c.characterId === "abram")!, ids)).toBe(false);
    expect(isCardUnlocked(characterCards(bookId).find((c) => c.characterId === "adam")!, ids)).toBe(false);
    const counts = collectionCounts(cards, ids);
    expect(counts.earned).toBeGreaterThan(0);
    expect(counts.earned).toBeLessThan(counts.collectible);
    expect(counts.comingSoon).toBeGreaterThan(0);
  });

  it("uses film-still crops or an Art coming placeholder, never requiring vector figures", () => {
    for (const card of characterCards(bookId)) {
      const visual = cardFrontVisual(card);
      expect(visual.kind, card.id).toBe("photo");
      if (visual.kind === "photo") {
        expect(visual.src).toMatch(/^\/art\/.+\.webp$/);
        const abs = path.join(root, "public", visual.src.replace(/^\//, ""));
        expect(fs.existsSync(abs), abs).toBe(true);
      }
    }
  });

  it("parses stored progress, keeping optional chapter, map, and timeline fields additive", () => {
    expect(parseProgress({ completedSceneIds: ["creation-light", "creation-light", ""] })).toEqual({
      completedSceneIds: ["creation-light"],
      completedChapterKeys: [],
      openedMapIds: [],
      viewedTimelineBooks: [],
    });
    expect(parseProgress({
      completedSceneIds: ["to-moab"],
      completedChapterKeys: ["ruth:1", "ruth:1"],
      openedMapIds: ["ruth-region"],
      viewedTimelineBooks: ["ruth"],
    })).toEqual({
      completedSceneIds: ["to-moab"],
      completedChapterKeys: ["ruth:1"],
      openedMapIds: ["ruth-region"],
      viewedTimelineBooks: ["ruth"],
    });
    expect(parseProgress(null).completedSceneIds).toEqual([]);
    expect(parseProgress(null).completedChapterKeys).toEqual([]);
  });
});

describe("collection progress persistence", () => {
  it("merges newly earned scenes into existing progress instead of replacing it", () => {
    const merged = mergeCompletedSceneIds(["creation-people"], DEMO_UNLOCK_SOME_SCENE_IDS);
    expect(merged).toContain("creation-people");
    for (const id of DEMO_UNLOCK_SOME_SCENE_IDS) expect(merged).toContain(id);
    const hook = fs.readFileSync(path.join(root, "src/components/collection/useCollectionProgress.ts"), "utf8");
    const scene = fs.readFileSync(path.join(root, "src/components/collection/SceneCompletion.tsx"), "utf8");
    const collection = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    expect(hook).toContain("recordCompletedScenes");
    expect(hook).toContain("pageshow");
    expect(hook).toContain("visibilitychange");
    expect(hook).toContain(String.raw`demo === "unlock-some"`);
    expect(hook).toContain("mergeCompletedSceneIds");
    expect(scene).toContain("recordCompletedScenes([sceneId])");
    expect(collection).toContain("recordCompletedScenes(sceneIds)");
    expect(collection).toContain("Reset preview collection");
  });

  it("persists the Genesis 1–3 cards shown in the reveal demo", () => {
    const cards = cardsForUnlockRevealDemo("genesis");
    expect(cards.map((card) => card.id)).toEqual([DEMO_REVEAL_DEFAULT_CARD_ID]);
    const ids = sceneIdsForCards(cards);
    expect(ids).toEqual(["creation-people"]);
    const after = mergeCompletedSceneIds([], ids);
    const adam = cardsForBook("genesis").find((card) => card.id === "char-adam");
    expect(adam).toBeTruthy();
    expect(isCardUnlocked(adam!, after)).toBe(true);
  });
});

describe("collection wiring", () => {

  it("counts earned/total from the active filter list and still includes locked character cards", () => {
    const cards = visibleCardsForBook(bookId);
    const ids = [...DEMO_UNLOCK_SOME_SCENE_IDS];
    const all = collectionCounts(cardsForCollectionFilter(cards, "all"), ids);
    const characters = cardsForCollectionFilter(cards, "characters");
    const characterCounts = collectionCounts(characters, ids);
    const primeval = cardsForCollectionFilter(cards, "Primeval");
    const primevalCounts = collectionCounts(primeval, ids);
    const guide = cardsForCollectionFilter(cards, "Guide");
    const guideCounts = collectionCounts(guide, ids);

    expect(all.total).toBe(cards.length);
    expect(all.earned).toBe(collectionCounts(cards, ids).earned);
    expect(characters.length).toBeGreaterThan(0);
    expect(characters.every((card) => card.type === "character")).toBe(true);
    expect(characters.some((card) => !isCardUnlocked(card, ids))).toBe(true);
    expect(characterCounts.total).toBe(characters.length);
    expect(characterCounts.earned).toBeLessThan(characterCounts.total);
    expect(characterCounts.earned).toBe(
      characters.filter((card) => isCardUnlocked(card, ids)).length,
    );
    expect(primeval.every((card) => card.type !== "character" && card.era === "Primeval")).toBe(true);
    expect(primevalCounts.total).toBe(primeval.length);
    expect(primevalCounts.earned).toBe(
      primeval.filter((card) => isCardUnlocked(card, ids)).length,
    );
    expect(guide.every((card) => card.era === "Guide")).toBe(true);
    expect(guideCounts.total).toBe(guide.length);

    const client = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    expect(client).toContain("albumCardCounts(completedSceneIds)");
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('aria-atomic="true"');
    // Characters shelf is the full character list, not earned-only.
    expect(client).not.toMatch(/characters\.filter\(\s*\(card\) => cardState/);
  });


  it("shows the earned counter only on the Cards tab, not on Favorite verses", () => {
    const client = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    const countAt = client.indexOf('data-testid="collection-count"');
    expect(countAt).toBeGreaterThan(-1);
        // Redesign (Jan 2, 2027): the one progress summary sits in the album control panel.
    const summaryAt = client.indexOf('className="album-summary"');
    expect(summaryAt).toBeGreaterThan(-1);
    expect(summaryAt).toBeLessThan(countAt);
    expect(client.indexOf('data-testid="collection-count"', countAt + 1)).toBe(-1);
    const favAt = client.indexOf('data-testid="collection-panel-favorites"');
    const treeAt = client.indexOf('data-testid="collection-panel-explore"');
    expect(favAt).toBeGreaterThan(countAt);
    expect(treeAt).toBeGreaterThan(favAt);
    const favoritesPanel = client.slice(favAt, treeAt);
    expect(favoritesPanel).toContain("<FavoriteVerses");
    expect(favoritesPanel).not.toContain("collection-count");
    expect(favoritesPanel).not.toMatch(/\bearned\b/);
  });

  it("does not show a Preview tip or ?demo= query strings on the collection page", () => {
    const page = fs.readFileSync(path.join(root, "src/app/collection/page.tsx"), "utf8");
    expect(page).not.toContain("Preview tip");
    expect(page).not.toContain("?demo=");
    expect(page).not.toMatch(/<code>/);
  });

  it("does not import vector character figures in the collection UI", () => {
    const files = [
      "src/components/collection/CardFrontArt.tsx",
      "src/components/collection/TradingCard.tsx",
      "src/components/collection/CollectionClient.tsx",
      "src/components/book/CastList.tsx",
    ];
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), "utf8");
      expect(src, rel).not.toContain("vector/characters");
      expect(src, rel).not.toContain("CharacterCardArt");
    }
  });
});
