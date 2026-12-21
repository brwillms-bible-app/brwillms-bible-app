import { describe, expect, it } from "vitest";
import {
  EXODUS_PROMISE_UNLOCK_SCENE_ID,
  PROMISE_UNLOCK_SCENE_OVERRIDES,
  allCollectionCards,
  cardsForScene,
  cardsUnlockingOnScene,
  completeScene,
  isCardUnlockable,
  isCardUnlocked,
  scenesForBook,
  lockedSceneLabel,
  unlockSceneIdFor,
  unlockTarget,
  type CollectionCard,
} from "@/lib/cards";
import fs from "node:fs";
import path from "node:path";

const FIRST_SCENE: Record<string, string> = {
  genesis: "creation-light",
  john: "the-word-became-flesh",
  leviticus: "called-from-the-tent",
  ruth: "to-moab",
  // Deuteronomy is enabled in the 5 Dec bundle (cast-fixes) and follows the first-scene rule.
  deuteronomy: "words-of-moses",
  // Joshua and Luke promise cards added Dec 19, 2026; both follow the first-scene rule.
  joshua: "joshua-be-strong-and-courageous",
  luke: "luke-theophilus",
};

function promises(): CollectionCard[] {
  return allCollectionCards().filter((card) => card.type === "promise");
}

describe("promise card unlocks (5 Dec 2026 decision)", () => {
  it("keeps all 65 promise cards (the original 46, Deuteronomy's 14, plus Joshua's 2 and Luke's 3) visible and unlockable", () => {
    const cards = promises();
    expect(cards.length).toBeGreaterThanOrEqual(158);
    expect(cards.filter((card) => card.bookId !== "deuteronomy").length).toBeGreaterThanOrEqual(144);
    expect(cards.every((card) => isCardUnlockable(card))).toBe(true);
    expect(cards.every((card) => !isCardUnlocked(card, []))).toBe(true);
  });

  it("unlocks promise cards from the book's first scene, and Exodus from the burning bush", () => {
    const byBook = new Map<string, CollectionCard[]>();
    for (const card of promises()) {
      const list = byBook.get(card.bookId) ?? [];
      list.push(card);
      byBook.set(card.bookId, list);
    }

    for (const [bookId, cards] of byBook) {
      const expected = bookId === "exodus" ? EXODUS_PROMISE_UNLOCK_SCENE_ID : (FIRST_SCENE[bookId] ?? scenesForBook(bookId)[0]?.id);
      expect(expected, bookId).toBeDefined();
      expect(scenesForBook(bookId)[0]?.id, bookId).toBe(
        bookId === "exodus" ? "exodus-israel-in-egypt" : expected,
      );
      for (const card of cards) {
        expect(unlockSceneIdFor(card), card.id).toBe(expected);
        expect(isCardUnlocked(card, [expected]), card.id).toBe(true);
        const target = unlockTarget(card);
        expect(target.kind, card.id).toBe("route");
        if (target.kind === "route") {
          expect(target.href, card.id).toBe(`/scene/${expected}`);
        }
      }

      const unlocked = completeScene([], expected!, bookId).newlyUnlocked.map((card) => card.id);
      for (const card of cards) {
        expect(unlocked, card.id).toContain(card.id);
      }
    }
  });

  it("does not wait for the later story scene, and keeps that scene as the card's story home", () => {
    const later = promises().filter((card) => card.sceneId && card.sceneId !== unlockSceneIdFor(card));
    expect(later.length).toBeGreaterThan(0);
    for (const card of later) {
      expect(isCardUnlocked(card, [card.sceneId!]), card.id).toBe(false);
      expect(completeScene([], card.sceneId!, card.bookId).newlyUnlocked.map((c) => c.id)).not.toContain(
        card.id,
      );
      expect(cardsForScene(card.sceneId!, card.bookId).map((c) => c.id)).toContain(card.id);
      expect(cardsUnlockingOnScene(card.sceneId!, card.bookId).map((c) => c.id)).not.toContain(card.id);
    }

    expect(completeScene([], "meant-for-good", "genesis").newlyUnlocked.map((c) => c.id)).not.toContain(
      "promise-meant-for-good",
    );
    expect(
      completeScene([], "creation-light", "genesis").newlyUnlocked.map((c) => c.id),
    ).toContain("promise-meant-for-good");
    expect(
      completeScene([], "exodus-israel-in-egypt", "exodus").newlyUnlocked.map((c) => c.id),
    ).not.toContain("promise-i-am-who-i-am");
  });

  it("names the unlock scene on a locked promise card, and leaves other types on their story scene", () => {
    const expected: Record<string, string> = {
      genesis: "Day One: Light Shines",
      exodus: "The Burning Bush",
      john: "The Word Became Flesh",
      leviticus: "Called from the Tent",
      ruth: "To Moab",
      deuteronomy: "The Words Moses Spoke",
      joshua: "Be Strong and Courageous",
      luke: "Prologue to Theophilus",
    };
    for (const card of promises()) {
      const expTitle = expected[card.bookId] ?? scenesForBook(card.bookId)[0]?.title;
      expect(lockedSceneLabel(card), card.id).toBe(expTitle);
    }
    const cain = allCollectionCards().find((card) => card.id === "char-cain")!;
    expect(lockedSceneLabel(cain)).toBe("Cain and Abel");
    const fruit = allCollectionCards().find((card) => card.id === "moment-the-fruit-is-taken")!;
    expect(lockedSceneLabel(fruit)).toBe("The Fall");
  });

  it("keeps the locked-hint wording and still opens the story scene after a promise card is earned", () => {
    const cardSrc = fs.readFileSync(path.join(__dirname, "../src/components/collection/TradingCard.tsx"), "utf8");
    const clientSrc = fs.readFileSync(path.join(__dirname, "../src/components/collection/CollectionClient.tsx"), "utf8");
    // Short locked hint approved and live on 5 Dec 2026.
    expect(cardSrc).toMatch(/🔒 <\/span>\s*Unlock\s*</);
    expect(cardSrc).toContain("{lockedSceneLabel(card)}");
    expect(clientSrc).toContain("function sceneMeta");
    expect(clientSrc).toContain("sceneForCard(card)");
    const first = promises().find((card) => card.id === "promise-the-first-promise")!;
    expect(first.sceneId).toBe("the-fall");
    expect(unlockSceneIdFor(first)).toBe("creation-light");
  });

  it("covers every book currently in the app, with the first scene built", () => {
    const counts: Record<string, number> = {};
    for (const card of promises()) counts[card.bookId] = (counts[card.bookId] ?? 0) + 1;
    expect(counts).toMatchObject({ genesis: 8, exodus: 18, leviticus: 3, ruth: 1, john: 16, deuteronomy: 14, joshua: 2, luke: 3 });
    for (const bookId of Object.keys(counts)) {
      const scenes = scenesForBook(bookId);
      expect(scenes.length, bookId).toBeGreaterThan(0);
      expect(scenes[0].status, bookId).toBe("built");
      const unlockId = bookId === "exodus" ? EXODUS_PROMISE_UNLOCK_SCENE_ID : scenes[0].id;
      expect(scenes.find((scene) => scene.id === unlockId)?.status, bookId).toBe("built");
    }
  });

  it("books added in the 66-book release are in the app and carry their own promise cards", () => {
    const expected: Record<string, number> = { zephaniah: 2, haggai: 3, zechariah: 4, malachi: 3, romans: 4 };
    for (const [bookId, count] of Object.entries(expected)) {
      expect(promises().filter((card) => card.bookId === bookId), bookId).toHaveLength(count);
    }
  });

  it("uses an override only for Exodus", () => {
    expect(PROMISE_UNLOCK_SCENE_OVERRIDES).toEqual({ exodus: "exodus-the-burning-bush" });
  });
});
