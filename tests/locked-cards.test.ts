import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  allCollectionCards,
  lockedCardAriaLabel,
  unlockTarget,
  visibleCardsForBook,
} from "@/lib/cards";
import { scenesForBook } from "@/lib/cards";

const root = path.resolve(__dirname, "..");

describe("tappable locked cards", () => {
  it("links every locked card that has a source to a valid existing route", () => {
    const scenePage = path.join(root, "src/app/scene/[id]/page.tsx");
    const chapterPage = path.join(root, "src/app/book/[slug]/[chapter]/page.tsx");
    const quizPage = path.join(root, "src/app/quizzes/page.tsx");
    expect(fs.existsSync(scenePage)).toBe(true);
    expect(fs.existsSync(chapterPage)).toBe(true);
    expect(fs.existsSync(quizPage)).toBe(true);

    const cards = allCollectionCards();
    const withSource: string[] = [];
    const comingSoon: string[] = [];
    for (const card of cards) {
      const scenes = scenesForBook(card.bookId);
      const target = unlockTarget(card, scenes);
      if (target.kind === "coming-soon") {
        comingSoon.push(card.id);
        continue;
      }
      withSource.push(card.id);
      expect(target.href.startsWith("/"), card.id).toBe(true);
      if (target.via === "scene") {
        expect(target.href, card.id).toMatch(/^\/scene\/[a-z0-9-]+$/);
        const sceneId = target.href.slice("/scene/".length);
        const scene = scenes.find((item) => item.id === sceneId);
        expect(scene, `${card.id} -> ${sceneId}`).toBeTruthy();
        expect(scene?.status, card.id).toBe("built");
        expect(target.label.length, card.id).toBeGreaterThan(0);
      } else if (target.via === "chapter") {
        expect(target.href, card.id).toMatch(/^\/book\/[a-z0-9-]+\/\d+$/);
      } else {
        throw new Error(`${card.id} has an unexpected unlock target`);
      }
    }
    expect(withSource.length).toBeGreaterThan(0);
    expect(comingSoon.length).toBeGreaterThan(0);
    expect(lockedCardAriaLabel(cards.find((c) => c.id === "char-cain")!)).toBe(
      "Unlock: open Cain and Abel. Cain",
    );
    expect(lockedCardAriaLabel(cards.find((c) => c.id === "char-abel")!)).toBe(
      "Unlock: open Cain and Abel. Abel",
    );
  });

  it("uses a real link and unlock hint for locked v1 cards, and a coming-soon notice when there is no source", () => {
    const component = fs.readFileSync(path.join(root, "src/components/collection/TradingCard.tsx"), "utf8");
    const client = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    expect(component).toContain("lockedCardAriaLabel");
    expect(component).toMatch(/🔒 <\/span>\s*Unlock\s*<\/span>/);
    expect(component).not.toContain("Unlock in:");
    expect(component).toContain("locked-card-link-");
    expect(component).toContain("coming-soon-card-");
    expect(client).toContain("coming-soon-toast");
    const cain = visibleCardsForBook("genesis").find((card) => card.id === "char-cain");
    const abel = visibleCardsForBook("genesis").find((card) => card.id === "char-abel");
    expect(cain).toBeTruthy();
    expect(abel).toBeTruthy();
    const cainTarget = unlockTarget(cain!);
    const target = unlockTarget(abel!);
    expect(cainTarget.kind).toBe("route");
    expect(target.kind).toBe("route");
    if (cainTarget.kind === "route") expect(cainTarget.href).toBe("/scene/cain-and-abel");
    if (target.kind === "route") expect(target.href).toBe("/scene/cain-and-abel");
    // Abram's Pharaoh is wired to the built Abram in Egypt scene (Genesis Definition of Done, 18 Dec 2026).
    const later = allCollectionCards().find((card) => card.id === "char-pharaoh")!;
    expect(unlockTarget(later).kind).toBe("route");
    const duplicate = allCollectionCards().find((card) => card.id === "moment-jacob-wrestles")!;
    expect(unlockTarget(duplicate).kind).toBe("coming-soon");
  });
});
